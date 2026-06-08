# Phase 0 Validation Notes

Phase 0 validates the roadmap corrections before any behavior or cleanup changes.
This note records the local evidence so later phases do not re-open items that
Claude already corrected or marked decision-sensitive.

## Evidence gathered

| Item | Result | Evidence | Phase 1+ action |
|---|---|---|---|
| `.codex/hooks` are active, not dead | Confirmed. Do not delete `.codex/hooks/*.mjs`. | `.codex/hooks.json` wires three hooks: `PreToolUse` for `Edit|Write` to `enforce-agent-scope.mjs`, `PreToolUse` for `Bash` to `block-dangerous-bash.mjs`, and `PostToolUse` for `Edit|Write` to `biome-format.mjs`. `knip.json` only lists `.claude/hooks/*.mjs` as root entries today, so the Codex hooks are false-positive unused files. | Add `.codex/hooks/*.mjs` to `knip.json` entries. Extend parity checks for hooks if implemented in the same safe tooling phase. |
| The npm `terraform` package is the wrong package | Confirmed. It is removable as dependency cleanup. | `node_modules/terraform/package.json` says `"description": "pre-processor engine that powers the harp web server"` and points at `sintaxi/terraform`, not HashiCorp/OpenTofu/Terragrunt. Repo tooling uses `terraform fmt` via the system toolchain, not this npm package. | Remove the root `terraform` dev dependency and the matching knip ignores, then verify the system `terraform`/`tofu` binary still formats infrastructure files. |
| `refactor-progress/` fate | No external dependency found. Do not delete without an owner decision. | `rg "refactor-progress" . --glob '!node_modules/**' --glob '!docs/refactor-plan/**'` finds only a self-reference inside `refactor-progress/package-tsconfig.md`. The tree contains 24 tracked historical progress files. | Prefer a historical/superseded banner in Phase 1 docs cleanup. Deletion would lose review history and needs owner confirmation. |
| Codex hook path portability | Absolute paths are not portable. A Codex-specific project variable was not found in local CLI help/config; current Codex examples use shell resolution with `$(git rev-parse --show-toplevel)` inside hook commands. | `.codex/hooks.json` hardcodes `/Users/gijs/Projects/runsheet/...`. Local `codex --version` is `codex-cli 0.137.0-alpha.4`. `codex --help` documents config overrides and hook trust, but no project-root token. OpenAI Codex issue examples show hook commands using `$(git rev-parse --show-toplevel)/.codex/hooks/...`. | Replace machine-specific paths only with a shell-resolved project-root command or document the limitation if that does not work locally. Do not invent a Codex-only token. |
| `@runsheet/events` producers | Confirmed dormant outside tests and worker relay scaffolding. Do not remove without a product/migration decision. | `rg "publishDomainEvent\\(|@runsheet/events" apps packages --glob '!packages/events/**' --glob '!apps/worker/src/events/**' --glob '!**/*.test.ts' --glob '!**/*.integration.test.ts'` returns only `apps/worker/package.json`. `docs/pubsub-migration.md` states domain events are inactive: no producers and relay not started. | Keep or document as migration scaffolding. Removing the package, worker relay files, or domain-event repository methods is risky and should be a dedicated decision/spec. |

## Skipped in Phase 0

- No runtime code changes. Phase 0 is validation-only.
- No deletion of `refactor-progress/`; the roadmap explicitly calls for an owner
  decision, and a banner is the safer default.
- No deletion of `@runsheet/events`; the package may be migration scaffolding,
  and removal would touch worker/database boundaries.
- No `.codex/hooks.json` path edit yet; it belongs with the Phase 1 knip/tooling
  changes and must be verified after editing.

## Commands run

- `git status --short --branch`
- `git rev-parse --git-dir`
- `git rev-parse --git-common-dir`
- `git rev-parse --show-superproject-working-tree`
- `git branch --show-current`
- `sed -n '1,220p' .codex/hooks.json`
- `sed -n '1,220p' knip.json`
- `sed -n '1,220p' node_modules/terraform/package.json`
- `rg "refactor-progress" . --glob '!node_modules/**' --glob '!docs/refactor-plan/**'`
- `rg "publishDomainEvent\\(|@runsheet/events" apps packages --glob '!packages/events/**' --glob '!apps/worker/src/events/**' --glob '!**/*.test.ts' --glob '!**/*.integration.test.ts'`
- `rg "createDomainEventRelay|runDomainEventRelayOnce|events/relay|relay" apps/worker/src docs/pubsub-migration.md README.md docs/dev/operating-manual.md`
- `codex --version`
- `codex --help`
