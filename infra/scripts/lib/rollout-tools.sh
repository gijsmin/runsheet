# shellcheck shell=bash
# Shared logic for the internal-tools rollout (sourced by rollout-tools-dev / -prd, which set
# `set -euo pipefail` and source _lib.sh first). Stops on error, never prints secrets, and the
# verification checks are NOT silenced — a failed check aborts the rollout.

# Hostname for a tool in an env: dev uses the "-dev" single-level suffix, prd uses none.
rt_host() { # <env> <prefix>
  local env="$1" prefix="$2"
  if [ "$env" = dev ]; then printf '%s-dev.runsheet.events' "$prefix"; else printf '%s.runsheet.events' "$prefix"; fi
}

# Read vm_ip from the env's OpenTofu env.tfvars (empty string if unset -> prd stays inert).
rt_vm_ip() { # <env>
  awk -F'"' '/^[[:space:]]*vm_ip[[:space:]]*=/ {print $2; exit}' "$ROOT/infra/tofu/envs/$1/env.tfvars"
}

rt_require_env_vars() {
  local v miss=0
  for v in KAMAL_REGISTRY_PASSWORD SOPS_AGE_KEY CLOUDFLARE_API_TOKEN AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY; do
    if printenv "$v" >/dev/null 2>&1; then echo "  ok   $v"; else echo "  MISS $v" >&2; miss=1; fi
  done
  if [ "$miss" -ne 0 ]; then
    echo "  set the missing variables and retry (none are printed)." >&2
    return 1
  fi
}

# A host behind Cloudflare Access must answer with a redirect to <team>.cloudflareaccess.com.
rt_verify_access() { # <host>
  local host="$1" hdrs
  hdrs="$(curl -sS -m 25 -o /dev/null -D - "https://$host" 2>/dev/null || true)"
  if printf '%s' "$hdrs" | grep -qiE 'location:.*cloudflareaccess\.com'; then
    echo "  ok   $host is gated by Cloudflare Access"
  else
    echo "  FAIL $host did NOT return a Cloudflare Access challenge:" >&2
    printf '%s\n' "$hdrs" | head -1 | sed 's/^/       /' >&2
    return 1
  fi
}

# A public host must be reachable and must NOT redirect to Access.
rt_verify_public() { # <host>
  local host="$1" hdrs code
  hdrs="$(curl -sS -m 25 -o /dev/null -D - "https://$host" 2>/dev/null || true)"
  if printf '%s' "$hdrs" | grep -qiE 'location:.*cloudflareaccess\.com'; then
    echo "  FAIL $host is behind Access but must be PUBLIC" >&2
    return 1
  fi
  code="$(curl -sS -m 25 -o /dev/null -w '%{http_code}' "https://$host" 2>/dev/null || echo 000)"
  case "$code" in
    2[0-9][0-9] | 3[0-9][0-9]) echo "  ok   $host is publicly reachable (HTTP $code)" ;;
    *)
      echo "  FAIL $host returned HTTP $code" >&2
      return 1
      ;;
  esac
}

# Valid edge TLS (curl validates the cert); 525/526 mean a Cloudflare<->origin cert problem.
rt_verify_tls() { # <host>
  local host="$1" code
  code="$(curl -sS -m 25 -o /dev/null -w '%{http_code}' "https://$host" 2>/dev/null || echo 000)"
  case "$code" in
    525 | 526)
      echo "  FAIL $host TLS HTTP $code — Cloudflare<->origin cert problem (check Full-strict + Origin CA)" >&2
      return 1
      ;;
    000)
      echo "  FAIL $host TLS handshake failed (edge cert?)" >&2
      return 1
      ;;
    *) echo "  ok   $host TLS valid (HTTP $code)" ;;
  esac
}

# The docker-socket-proxy must publish only on the host loopback, never a public address.
rt_verify_socket_loopback() { # <env>
  local env="$1" binds
  binds="$(ssh "$(ssh_target "$env")" "ss -tlnH 'sport = :2375' 2>/dev/null | awk '{print \$4}'" 2>/dev/null || true)"
  if [ -z "$binds" ]; then
    echo "  FAIL docker-socket-proxy is not listening on :2375" >&2
    return 1
  fi
  if printf '%s\n' "$binds" | grep -qE '0\.0\.0\.0|^\*|\[::\]'; then
    echo "  FAIL docker-socket-proxy bound to a NON-loopback address:" >&2
    printf '%s\n' "$binds" | sed 's/^/       /' >&2
    return 1
  fi
  echo "  ok   docker-socket-proxy bound to loopback only:"
  printf '%s\n' "$binds" | sed 's/^/       /'
}

rt_verify_backups() { # <env>
  local env="$1" out
  out="$(ssh "$(ssh_target "$env")" "ls -1 /srv/runsheet/backups/tools/tools-*.tar.gz 2>/dev/null | tail -3" 2>/dev/null || true)"
  if [ -z "$out" ]; then
    echo "  FAIL no backup archives under /srv/runsheet/backups/tools" >&2
    return 1
  fi
  echo "  ok   backup archives present:"
  printf '%s\n' "$out" | sed 's/^/       /'
}

# Full rollout (or --check preflight only). <env> = dev|prd, <mode> = run|--check.
rt_main() { # <env> <mode>
  local env="$1" mode="${2:-run}" suffix
  if [ "$env" = dev ]; then suffix="-dev"; else suffix=""; fi
  local h_uptime h_status h_logs h_monitor
  h_uptime="uptime${suffix}.runsheet.events"
  h_status="status${suffix}.runsheet.events"
  h_logs="logs${suffix}.runsheet.events"
  h_monitor="monitor${suffix}.runsheet.events"

  echo "== [1] required local tools =="
  need kamal && need docker && need curl && need ssh && need tofu && need ansible-playbook && need sops
  echo "  ok"

  echo "== [2] required environment variables =="
  rt_require_env_vars

  echo "== [3] real SOPS secret files =="
  if [ ! -f "$ROOT/infra/secrets/$env/tools-shared.env.enc" ]; then
    echo "  FAIL infra/secrets/$env/tools-shared.env.enc missing — run: infra/scripts/bootstrap-tools-secrets $env" >&2
    return 2
  fi
  echo "  ok   tools-shared.env.enc present"

  echo "== [4] Dozzle fallback auth (users.yml) =="
  if [ ! -f "$ROOT/infra/kamal/tools/dozzle/config/users.yml" ]; then
    echo "  FAIL users.yml missing — Dozzle fallback auth is REQUIRED. Run: infra/scripts/bootstrap-dozzle-users" >&2
    return 2
  fi
  echo "  ok   users.yml present"

  if [ -z "$(rt_vm_ip "$env")" ]; then
    echo "  FAIL vm_ip unset for $env in infra/tofu/envs/$env/env.tfvars" >&2
    return 2
  fi

  if [ "$mode" = "--check" ]; then
    echo
    echo "PRE-FLIGHT OK — prerequisites satisfied for $env. No deploy performed (--check)."
    return 0
  fi

  echo "== [5] Ansible host prep (data dirs + backup timer) =="
  (cd "$ROOT/infra/ansible" && ansible-playbook -i "inventory/$env.yml" playbooks/tools.yml)

  echo "== [6] Cloudflare DNS (OpenTofu apply) =="
  (cd "$ROOT/infra/tofu/envs/$env/cloudflare/dns" && tofu apply -auto-approve -var-file="../../env.tfvars")

  echo "== [7] Cloudflare Access (OpenTofu apply) - must exist BEFORE Dozzle =="
  (cd "$ROOT/infra/tofu/envs/$env/cloudflare/access" && tofu apply -auto-approve -var-file="../../env.tfvars")

  echo "== [8] render Kamal configs =="
  local t
  for t in docker-socket-proxy dozzle uptime-kuma; do "$ROOT/infra/scripts/deploy-tool" "$t" "$env" --config-only; done
  if [ -f "$ROOT/infra/secrets/$env/tools-beszel.env.enc" ]; then
    "$ROOT/infra/scripts/deploy-tool" beszel "$env" --config-only
  else
    echo "  (beszel config render deferred — agent secret not present until pairing)"
  fi

  echo "== [9] deploy Uptime Kuma =="
  "$ROOT/infra/scripts/deploy-tool" uptime-kuma "$env"

  echo "== [10] verify $h_uptime is Access-protected =="
  rt_verify_access "$h_uptime"
  echo "== [11] verify $h_status is public =="
  rt_verify_public "$h_status"
  echo "== [12] verify TLS (edge + Full-strict origin) =="
  rt_verify_tls "$h_uptime"
  rt_verify_tls "$h_status"

  echo "== [13] deploy docker-socket-proxy =="
  "$ROOT/infra/scripts/deploy-tool" docker-socket-proxy "$env"
  echo "== [14] verify docker-socket-proxy is loopback/private only =="
  rt_verify_socket_loopback "$env"

  echo "== [15] deploy Beszel hub =="
  "$ROOT/infra/scripts/deploy-tool" beszel "$env"

  echo "== [16/17] Beszel agent pairing =="
  if [ -f "$ROOT/infra/secrets/$env/tools-beszel.env.enc" ]; then
    "$ROOT/infra/scripts/bootstrap-beszel-agent" "$env"
    rt_verify_access "$h_monitor"
  else
    echo "  STOP — Beszel agent is not paired yet (no tools-beszel.env.enc)."
    echo "    1) open https://$h_monitor (through Access), create the admin, 'Add System' -> KEY + TOKEN"
    echo "    2) infra/scripts/encrypt-secret $env tools-beszel    # fill KEY / TOKEN"
    echo "    3) re-run this rollout (idempotent) — it will pair the agent and continue to Dozzle"
    echo
    echo "Stopping before Dozzle by design: pair Beszel, then re-run."
    return 0
  fi

  echo "== [18] deploy Dozzle (Access applied in [7]; fallback auth confirmed in [4]) =="
  "$ROOT/infra/scripts/deploy-tool" dozzle "$env"
  echo "== [19] verify $h_logs is Access-protected =="
  rt_verify_access "$h_logs"

  echo "== [20] run a backup now =="
  "$ROOT/infra/scripts/tools-backup-now" "$env" >/dev/null
  echo "== [21] confirm backup files exist =="
  rt_verify_backups "$env"

  echo
  echo "== [22] SUMMARY ($env) =="
  echo "  deployed : uptime-kuma, docker-socket-proxy, beszel (hub+agent), dozzle"
  echo "  private  : https://$h_uptime  https://$h_monitor  https://$h_logs  (Cloudflare Access)"
  echo "  public   : https://$h_status"
  echo "  backups  : /srv/runsheet/backups/tools on the VM"
}
