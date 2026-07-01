# Internal tooling stack — security

These are admin tools with privileged visibility (container logs, host metrics). Treat them as
sensitive. This page documents the access model honestly, including its sharp edges.

## Access model

- **Primary gate: Cloudflare Access** on every private tool host (`logs` / `monitor` / `uptime`, orange-cloud). Only the
  allowlisted identity (`gijsmin@gmail.com` / `@runsheet.events`, via email One-time PIN by
  default) can reach the edge. See [domains.md](domains.md).
- **Backstop: each tool's own login.** Beszel and Uptime Kuma have native logins; Dozzle uses
  `simple` file auth (`config/users.yml`, bcrypt). This is required because of the origin
  bypass below.
- **Public exception:** only `status.<domain>` is public (no Access app). The Uptime Kuma
  admin dashboard still requires a login even when reached via the status hostname.

## ⚠️ Origin-bypass caveat (important)

The tools are Cloudflare-proxied, but they share the **same public `:80/:443`** on the VM with
the api — and the api is **grey-cloud** (its IP is publicly reachable by design, for Let's
Encrypt). So a determined actor who knows the origin IP can send a request **directly** to the
origin with `Host: logs.runsheet.events` and **bypass Cloudflare Access** entirely.

We **cannot** firewall `:80/:443` to Cloudflare IPs only, because that would break the
grey-cloud api. Therefore:

- **Mitigation in place:** every tool keeps its own authentication (above). Cloudflare Access
  is the primary gate; the per-tool login is the backstop against a direct origin hit. **Do
  not disable per-tool auth**, and do not switch Dozzle to `forward-proxy` auth (which would
  trust a spoofable `Remote-User` header on a direct hit).
- **Stronger option (future):** a **Cloudflare Tunnel** for the tools removes the bypass
  entirely (no public port for the tools) and also removes the Origin-cert / Full-strict setup. It was
  not chosen for this phase (orange-cloud + Access was selected), but it is the recommended
  hardening if these tools hold more sensitive data later.

## Docker socket

Dozzle and the Beszel agent need the Docker API. A raw `/var/run/docker.sock` mount is
**root-equivalent on the host**, so we do not give it to them.

- **`docker-socket-proxy`** (`tecnativa/docker-socket-proxy`, pinned) is the **only** container
  that mounts the socket (read-only). It exposes a **filtered, read-only** subset of the API
  (`POST=0`; only `CONTAINERS`, `INFO`, `EVENTS`, `PING`, `VERSION`, `DISTRIBUTION`/`SYSTEM`
  etc. **disabled**) on the **host loopback only** (`127.0.0.1:2375`).
- Dozzle (bridge network) reaches it via `host.docker.internal:2375`; the Beszel agent (host
  network) via `127.0.0.1:2375`. Neither holds the raw socket.
- `POST=0` blocks container create/exec/stop/etc. — the proxy can read state and stream logs,
  but cannot mutate anything. The loopback bind means it is never reachable off-box.
- **Residual risk:** read access to logs/stats can still reveal sensitive runtime data; this is
  inherent to a log/metrics viewer and is why the tools sit behind Access + per-tool auth.

## Least privilege & container hygiene

- **No `--privileged`**, no host PID, no extra capabilities. The Beszel agent uses host
  **networking** (required for network-interface stats) but no elevated privileges; it reads
  the Docker API only through the read-only proxy.
- **Restart policy:** Kamal runs every app/accessory container with `--restart unless-stopped`.
- **Resource limits:** each container has a `memory` (and `cpus`) cap in its Kamal config to
  protect the shared 4 GB VM (Dozzle 128m, Beszel hub 256m, agent 128m, Uptime Kuma 384m,
  socket-proxy 32m).
- **Pinned images:** wrapper `Dockerfile`s pin the upstream tag; never `latest`.

## Secrets

- Stored with **SOPS + age**, like the rest of infra: `infra/secrets/<env>/tools-*.env.enc`.
  Only the encrypted files and the plaintext `*.env.enc.example` placeholders are committed.
- **Never committed:** decrypted `.kamal/secrets*` (gitignored; written transiently by the
  deploy scripts/CI and removed on exit), the real `users.yml`, the Cloudflare Origin private
  key, the Beszel `KEY`/`TOKEN`, the GHCR token.
- **Generate strong secrets:** bcrypt for Dozzle via `docker run --rm amir20/dozzle:<pin>
  generate …`; Beszel KEY/TOKEN come from the hub UI; the Origin cert from Cloudflare.
- CI (`tools-config-check.yml`) asserts no decrypted secrets / `users.yml` are tracked and that
  any real `tools-*.env.enc` is SOPS-encrypted.

## Logging / observability

- Dozzle is **live viewing only** — it does **not** store logs and must not replace structured
  logging. No log retention, no shipping.
- Do not point error tracking (Sentry) at these tools, and do not send their contents anywhere.
- Beszel/Uptime Kuma data is local SQLite (see [backups.md](backups.md)); it contains
  monitoring config + history, not customer data.

## Must-nots

- ❌ Do not expose Dozzle, Beszel, or the Uptime Kuma **dashboard** publicly (Access only).
- ❌ Do not mount the raw Docker socket into Dozzle/Beszel (use the proxy).
- ❌ Do not disable a tool's own login (it is the origin-bypass backstop).
- ❌ Do not open new public ports on the VM for these tools (they ride kamal-proxy `:443`).
