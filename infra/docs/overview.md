# Infrastructure Overview

Runsheet runs `api` and `worker` on an AWS VM with Docker/Kamal. Frontends (`web`, `dashboard`, `external`) are Cloudflare Pages direct-upload apps.

OpenTofu owns cloud resources, Ansible owns host configuration, Kamal owns Docker rollout, SOPS owns encrypted secrets, and Taskfile owns operator commands.

Start with:

```bash
task infra:check
```
