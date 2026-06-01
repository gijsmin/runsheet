---
name: runsheet-verify
description: Run the Runsheet verification chain and report pass/fail. Use when asked to verify changes, run checks before a PR, or confirm the repo is green. Pass "full" for the complete chain.
disable-model-invocation: true
allowed-tools: Bash(pnpm verify:fast) Bash(pnpm verify)
---

Run the repository verification chain and report the result.

- Default: run `pnpm verify:fast` (workspace typecheck + lint).
- If `$ARGUMENTS` contains `full`: run `pnpm verify` (codegen:check, db:check, typecheck, lint, test:all, build).

Report which command ran, pass or fail, and — on failure — the first failing step with its output. Do not fix anything unless asked.
