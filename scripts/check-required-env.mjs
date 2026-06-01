#!/usr/bin/env node
// Every env var the api / worker REQUIRE in production must be supplied by the matching
// Cloud Run stack's `env` or `secret_env`, so a revision can't boot and then fail config
// validation. Plain Node, no deps (the repo requires Node >=24).
//
// "Required in production" = the quoted key passed to requireInProduction(ctx, "KEY", …),
// validateProductionSecret(env.X, "KEY", …), or each ["KEY", env.KEY] tuple inside
// requireAllInProduction(ctx, [ … ]). Best-effort: a handful of bespoke validators
// (e.g. validateDashboardOrigins) aren't seen, so it under-checks rather than false-fails —
// the production-smoke boot in ci.yml is the backstop.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");
const errors = [];

const REQUIRE_RE =
  /(?:requireInProduction|validateProductionSecret)\([^,]+,\s*"([^"]+)"/g;

const listConfigTs = (dir) =>
  readdirSync(join(root, dir))
    .filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))
    .map((f) => `${dir}/${f}`);

const collectRequired = (files) => {
  const keys = new Set();
  for (const f of files) {
    const src = read(f);
    for (const m of src.matchAll(REQUIRE_RE)) keys.add(m[1]);
    // requireAllInProduction(ctx, [ ["KEY", env.KEY], … ]) — pull each tuple's key.
    for (const block of src.matchAll(/requireAllInProduction\(([\s\S]*?)\n\s*\);/g)) {
      for (const t of block[1].matchAll(/\[\s*"([^"]+)"/g)) keys.add(t[1]);
    }
  }
  return keys;
};

// `env { … }` and `secret_env { … }` keys from a Cloud Run stack (the leading newline+name
// keeps `env` from also matching `secret_env`).
const stackProvidedKeys = (rel) => {
  const src = read(rel);
  const keys = new Set();
  for (const block of ["env", "secret_env"]) {
    const m = src.match(
      new RegExp(`\\n\\s*${block}\\s*=\\s*\\{([\\s\\S]*?)\\n\\s*\\}`),
    );
    for (const k of (m?.[1] ?? "").matchAll(/(\w+)\s*=/g)) keys.add(k[1]);
  }
  return keys;
};

const services = [
  {
    name: "api",
    required: collectRequired([
      ...listConfigTs("apps/api/src/app/config"),
      "apps/api/src/modules/email/config.ts",
    ]),
    stack: "infra/live/dev/cloud-run-api/terragrunt.hcl",
  },
  {
    name: "worker",
    required: collectRequired(listConfigTs("apps/worker/src/config")),
    stack: "infra/live/dev/cloud-run-worker/terragrunt.hcl",
  },
];

for (const s of services) {
  const provided = stackProvidedKeys(s.stack);
  for (const key of [...s.required].sort()) {
    if (!provided.has(key)) {
      errors.push(
        `${s.name}: required-in-prod env "${key}" is not in the cloud-run-${s.name} stack env/secret_env`,
      );
    }
  }
}

if (errors.length > 0) {
  console.error("required-env coverage FAILED:");
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(
  `required-env OK: api ${services[0].required.size} required key(s), worker ${services[1].required.size} required key(s) — all covered.`,
);
