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
  -p 9000:9000 \
  -e S3PROXY_ENDPOINT=http://0.0.0.0:9000 \
  -e S3PROXY_AUTHORIZATION=aws-v4 \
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

- `S3PROXY_AUTHORIZATION=aws-v4` enables AWS Signature v4 validation. The API signs every request with SigV4 through `@aws-sdk/client-s3`.
- `S3PROXY_CORS_ALLOW_ALL=true` makes S3Proxy reply with permissive CORS headers so the dashboard can `PUT` and `GET` directly. Tighten this in any shared environment.
- `S3PROXY_IGNORE_UNKNOWN_HEADERS=true` is defensive: it tells S3Proxy not to reject requests that carry headers it does not recognise. The dashboard relies on the API's `buildPutHeaders` to send only `Content-Type`; this flag is belt-and-braces in case the SDK adds a header in a future version.
- `JCLOUDS_PROVIDER=filesystem` writes objects under `/data` inside the container. The named volume `s3proxy_data` persists across container restarts.

Create the local bucket. Use the AWS CLI against the S3Proxy endpoint (this exercises the S3 API end-to-end and matches what production looks like):

```bash
AWS_ACCESS_KEY_ID=local-identity \
AWS_SECRET_ACCESS_KEY=local-credential \
aws --endpoint-url http://localhost:9000 \
  s3 mb s3://runsheet-dev
```

Or, equivalently, create the directory directly inside the volume:

```bash
docker exec s3proxy mkdir -p /data/runsheet-dev
```

Configure the repo-root `.env`:

```dotenv
S3_ENDPOINT=http://localhost:9000
S3_REGION=us-east-1
S3_BUCKET=runsheet-dev
S3_ACCESS_KEY_ID=local-identity
S3_SECRET_ACCESS_KEY=local-credential
S3_FORCE_PATH_STYLE=true
```

`S3_REGION` can be any value — S3Proxy validates the signature using whatever region the client signed with, so the client and S3Proxy stay consistent as long as `S3_REGION` does not change between signing and verification. `us-east-1` is the AWS default.

Upload/download TTLs and the global upload size cap are code constants in the
API, not environment variables.

## Smoke test

With S3Proxy running and the bucket created, you can confirm round-trip uploads without the dashboard:

```bash
echo "hello" > /tmp/hello.txt

AWS_ACCESS_KEY_ID=local-identity \
AWS_SECRET_ACCESS_KEY=local-credential \
aws --endpoint-url http://localhost:9000 \
  s3 cp /tmp/hello.txt s3://runsheet-dev/hello.txt

AWS_ACCESS_KEY_ID=local-identity \
AWS_SECRET_ACCESS_KEY=local-credential \
aws --endpoint-url http://localhost:9000 \
  s3 ls s3://runsheet-dev/
```

If both commands succeed, the API and dashboard should be able to upload through the same endpoint.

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

Nothing else changes when you move from S3Proxy (dev) to Cloudflare R2 (prod) — both speak the S3 API and the API talks to them through `@aws-sdk/client-s3` with SigV4. Production sets `S3_ENDPOINT` to the R2 endpoint, `S3_REGION=auto` (or the R2 region), and supplies real credentials. `S3_FORCE_PATH_STYLE=true` works for both R2 and S3Proxy.

## Production Readiness Notes

- Configure R2/S3 credentials before booting production; production config fails when required storage env is missing.
- Keep buckets private. 0004 uses signed PUT and GET URLs only.
- Add cleanup jobs before broad production use for expired pending uploads, failed uploads, and deleted rows with missing `storage_deleted_at`.
- Rate limiting and abuse controls should be reviewed before opening external uploads broadly.
- Virus scanning is explicitly deferred by spec 0004; production rollout must accept that risk or add scanning in a later spec.
