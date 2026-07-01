#!/usr/bin/env node
// Every env var the api / worker REQUIRE in production must be supplied by the matching Kamal
// deploy manifest (env.clear or env.secret), so a deploy can't boot and then fail config
// validation. Plain Node, no deps (the repo requires Node >=24).
//
// "Required in production" = the quoted key passed to requireInProduction(ctx, "KEY", …),
// validateProductionSecret(env.X, "KEY", …), or each ["KEY", env.KEY] tuple inside
// requireAllInProduction(ctx, [ … ]). Best-effort: a handful of bespoke validators
// (e.g. validateDashboardOrigins) aren't seen, so it under-checks rather than false-fails —
// the production-smoke boot in ci.yml is the backstop.
//
// Kamal env lives in the base config/deploy.yml plus the per-env config/deploy.<env>.yml that
// is merged over it; dev is the canonical destination (prd mirrors it). Secrets listed under
// env.secret are decrypted from infra/secrets/<env>/<service>.env.enc (SOPS+age) at deploy time.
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

// env.clear map keys + env.secret list items from a Kamal deploy manifest. Comments and blank
// lines are skipped so they never end a section early. A per-env overlay need not declare env.
const kamalProvidedKeys = (rel) => {
  const keys = new Set();
  let src;
  try {
    src = read(rel);
  } catch {
    return keys;
  }
  let inEnv = false;
  let section = null; // "clear" | "secret"
  for (const raw of src.split("\n")) {
    const line = raw.replace(/\r$/, "");
    if (line.trim() === "" || line.trim().startsWith("#")) continue;
    if (/^\S/.test(line)) {
      inEnv = /^env:/.test(line);
      section = null;
      continue;
    }
    if (!inEnv) continue;
    const sectionMatch = line.match(/^ {2}(clear|secret):\s*$/);
    if (sectionMatch) {
      section = sectionMatch[1];
      continue;
    }
    if (/^ {2}\S/.test(line)) {
      section = null; // a different 2-space key under env: ends the subsection
      continue;
    }
    if (section === "clear") {
      const m = line.match(/^ {4}([A-Za-z_][A-Za-z0-9_]*):/);
      if (m) keys.add(m[1]);
    } else if (section === "secret") {
      const m = line.match(/^ {4}-\s*([A-Za-z_][A-Za-z0-9_]*)\s*$/);
      if (m) keys.add(m[1]);
    }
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
    manifests: [
      "infra/kamal/apps/api/config/deploy.yml",
      "infra/kamal/apps/api/config/deploy.dev.yml",
    ],
  },
  {
    name: "worker",
    required: collectRequired(listConfigTs("apps/worker/src/config")),
    manifests: [
      "infra/kamal/apps/worker/config/deploy.yml",
      "infra/kamal/apps/worker/config/deploy.dev.yml",
    ],
  },
];

for (const s of services) {
  const provided = new Set();
  for (const manifest of s.manifests) {
    for (const key of kamalProvidedKeys(manifest)) provided.add(key);
  }
  for (const key of [...s.required].sort()) {
    if (!provided.has(key)) {
      errors.push(
        `${s.name}: required-in-prod env "${key}" is not in the kamal ${s.name} deploy manifest (env.clear/env.secret)`,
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
  `required-env OK: api ${services[0].required.size} required key(s), worker ${services[1].required.size} required key(s) — all covered by Kamal env.`,
);
