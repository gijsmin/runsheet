# Files And Media Development

Spec 0004 uses S3-compatible object storage through the AWS SDK v3 path. Local development uses [S3Proxy](https://github.com/gaul/s3proxy) with the filesystem backend; there is no local filesystem storage provider in the API itself. Production runs against Cloudflare R2 (or another S3-compatible provider) through the same code path.

## Why S3Proxy

S3Proxy is a small Java service that speaks the S3 API and persists objects to a local directory (via [jclouds](https://jclouds.apache.org/)'s filesystem backend). Compared to MinIO it is lighter, has a smaller image, and avoids MinIO-specific quirks around presigned URLs and CORS. The same `S3_*` environment variables drive the API in dev and in production — only the endpoint changes.

## Local S3Proxy

Start S3Proxy:

```bash
docker volume create s3proxy_data

docker run -d \
  --name s3proxy \
  --restart unless-stopped \
  -p 127.0.0.1:9000:9000 \
  -e S3PROXY_ENDPOINT=http://0.0.0.0:9000 \
  -e S3PROXY_AUTHORIZATION=none \
  -e S3PROXY_IDENTITY=local-identity \
  -e S3PROXY_CREDENTIAL=local-credential \
  -e S3PROXY_CORS_ALLOW_ALL=true \
  -e S3PROXY_IGNORE_UNKNOWN_HEADERS=true \
  -e JCLOUDS_PROVIDER=filesystem \
  -e JCLOUDS_FILESYSTEM_BASEDIR=/data \
  -v s3proxy_data:/data \
  andrewgaul/s3proxy:latest
```

Notes:

- `S3PROXY_AUTHORIZATION=none` lets browser/public reads work locally, matching production's public-read R2 custom domain. This disables S3Proxy's signature checks, so keep the Docker port bound to `127.0.0.1` and use this setup only for local development. The API still signs upload requests with SigV4 through `@aws-sdk/client-s3`; S3Proxy accepts them without validating the signature.
- `S3PROXY_CORS_ALLOW_ALL=true` makes S3Proxy reply with permissive CORS headers so the dashboard can `PUT` and `GET` directly. Tighten this in any shared environment.
- `S3PROXY_IGNORE_UNKNOWN_HEADERS=true` is defensive: it tells S3Proxy not to reject requests that carry headers it does not recognise. The dashboard relies on the API's `buildPutHeaders` to send only `Content-Type`; this flag is belt-and-braces in case the SDK adds a header in a future version.
- `JCLOUDS_PROVIDER=filesystem` writes objects under `/data` inside the container. The named volume `s3proxy_data` persists across container restarts.

If you already have the old SigV4-only local container, recreate just the
container while keeping the `s3proxy_data` volume:

```bash
docker rm -f s3proxy
# then rerun the docker run command above
```

Create the local bucket. Use the AWS CLI against the S3Proxy endpoint (this exercises the S3 API end-to-end and matches what production looks like):

```bash
AWS_ACCESS_KEY_ID=local-identity \
AWS_SECRET_ACCESS_KEY=local-credential \
aws --endpoint-url http://localhost:9000 \
  s3 mb s3://attendoor-dev
```

Or, equivalently, create the directory directly inside the volume:

```bash
docker exec s3proxy mkdir -p /data/attendoor-dev
```

Configure the repo-root `.env`:

```dotenv
S3_ENDPOINT=http://localhost:9000
S3_REGION=us-east-1
S3_BUCKET=attendoor-dev
S3_ACCESS_KEY_ID=local-identity
S3_SECRET_ACCESS_KEY=local-credential
S3_FORCE_PATH_STYLE=true
# Public base URL for public-safe reads. Include the bucket name for S3Proxy's
# path-style URLs.
S3_PUBLIC_BASE_URL=http://localhost:9000/attendoor-dev
```

`S3_REGION` can be any value — S3Proxy validates the signature using whatever region the client signed with, so the client and S3Proxy stay consistent as long as `S3_REGION` does not change between signing and verification. `us-east-1` is the AWS default.

The upload-URL TTL and the global upload size cap are code constants in the
API, not environment variables. There is no download TTL: reads of public-safe
files use the stable public URL, and signed URLs exist only for uploads.

## Smoke test

With S3Proxy running and the bucket created, you can confirm round-trip uploads without the dashboard:

```bash
echo "hello" > /tmp/hello.txt

AWS_ACCESS_KEY_ID=local-identity \
AWS_SECRET_ACCESS_KEY=local-credential \
aws --endpoint-url http://localhost:9000 \
  s3 cp /tmp/hello.txt s3://attendoor-dev/hello.txt

AWS_ACCESS_KEY_ID=local-identity \
AWS_SECRET_ACCESS_KEY=local-credential \
aws --endpoint-url http://localhost:9000 \
  s3 ls s3://attendoor-dev/

curl -i http://localhost:9000/attendoor-dev/hello.txt
```

If the AWS CLI commands succeed and `curl` returns `200 OK`, the API and
dashboard should be able to upload through the same endpoint and render public
file previews from `S3_PUBLIC_BASE_URL`.

## CORS

`S3PROXY_CORS_ALLOW_ALL=true` covers local development. The dashboard sends `PUT` with `Content-Type` and a file body to the presigned URL; S3Proxy responds with `Access-Control-Allow-Origin: *` for the preflight and the actual request.

If you need to restrict origins in a shared dev/staging environment, replace `S3PROXY_CORS_ALLOW_ALL=true` with explicit lists:

```bash
-e S3PROXY_CORS_ALLOW_ORIGINS=http://localhost:3300 \
-e S3PROXY_CORS_ALLOW_METHODS=PUT,GET,HEAD,DELETE \
-e S3PROXY_CORS_ALLOW_HEADERS=Content-Type,Authorization
```

Do not require `Content-Length` as an allowed request header — browsers do not let JavaScript set it.

## Switching backends

Nothing else changes when you move from S3Proxy (dev) to Cloudflare R2 (prod) — both speak the S3 API and the API talks to them through `@aws-sdk/client-s3` with SigV4. Local S3Proxy accepts those signed requests without validating them; production R2 validates the real credentials. Production sets `S3_ENDPOINT` to the R2 endpoint, `S3_REGION=auto` (or the R2 region), and supplies real credentials. `S3_FORCE_PATH_STYLE=true` works for both R2 and S3Proxy.

## Public file URLs

Public-safe assets (template/email images, event images, workspace logos, user
avatars) are served as **stable public URLs**, not signed URLs. The object key
is a flat, opaque `{fileId}.{extension}` (random UUID + validated-MIME
extension), and the public URL is simply `{S3_PUBLIC_BASE_URL}/{key}`:

- prod: `https://files.runsheet.events/4d3c2b1a-0f9e-4d8c-7b6a-5e4d3c2b1a09.png`
- dev: `https://files.dev.runsheet.events/4d3c2b1a-0f9e-4d8c-7b6a-5e4d3c2b1a09.png`

In production/dev this is the R2 **custom domain**, which serves the bucket's
objects publicly over HTTPS (no bucket in the path). The deploy config sets
`S3_PUBLIC_BASE_URL` per environment (`infra/kamal/apps/api/config/deploy.{dev,prd}.yml`);
production boot fails if it is missing.

**Reads are never signed** — there are no signed GET/download URLs. Signed URLs
exist only for uploads (presigned PUT). When `S3_PUBLIC_BASE_URL` is unset, a
public file's URL resolves to `null`.

Treat anything on `files.<domain>` as **public and non-revocable**: the URL has
no expiry, and the unguessable UUID resists enumeration but is not
authorization. Private/sensitive kinds (future) must **not** live in this bucket
— they belong in a separate private bucket (`custom_domain = ""` in the
`cloudflare-r2` module) with their own access mechanism.

### Local previews

The documented local S3Proxy command uses `S3PROXY_AUTHORIZATION=none`, so
public file URLs work without signed GETs. Set `S3_PUBLIC_BASE_URL` to the
path-style bucket URL:

```dotenv
S3_PUBLIC_BASE_URL=http://localhost:9000/attendoor-dev
```

If your local bucket uses another name, replace `attendoor-dev` with that bucket
name. This mirrors production, where the bucket is publicly readable.

## Production Readiness Notes

- Configure R2/S3 credentials and `S3_PUBLIC_BASE_URL` before booting production; production config fails when required storage env is missing.
- The public bucket (R2 custom domain) is intentionally public-read for public-safe assets. Never store private/sensitive files there — use a separate private bucket. Reads use stable public URLs; signed URLs are upload-only.
- Add cleanup jobs before broad production use for expired pending uploads, failed uploads, and deleted rows with missing `storage_deleted_at`.
- Rate limiting and abuse controls should be reviewed before opening external uploads broadly.
- Virus scanning is explicitly deferred by spec 0004; production rollout must accept that risk or add scanning in a later spec.
