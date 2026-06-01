// Validates the split message files. Because messages are authored split-by-domain but
// compile into one flat, global keyspace, this guards the invariants Paraglide assumes:
//   1. every JSON file is valid
//   2. the expected domain files exist for every locale
//   3. no duplicate keys across files for the same locale
//   4. every en key exists in nl
//   5. every nl key exists in en
//
// Run: `pnpm --filter @runsheet/i18n2 validate` (plain Node, no extra deps).

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const LOCALES = ["en", "nl"];
const DOMAINS = ["common", "seo", "web", "not-found"];

/** @type {string[]} */
const errors = [];
/** @type {Record<string, Map<string, string>>} key -> source file, per locale */
const keysByLocale = {};

for (const locale of LOCALES) {
  const keys = new Map();
  keysByLocale[locale] = keys;
  for (const domain of DOMAINS) {
    const rel = `messages/${locale}/${domain}.json`;
    const file = join(root, rel);
    if (!existsSync(file)) {
      errors.push(`Missing file: ${rel}`);
      continue;
    }
    let data;
    try {
      data = JSON.parse(readFileSync(file, "utf8"));
    } catch (error) {
      errors.push(`Invalid JSON in ${rel}: ${error.message}`);
      continue;
    }
    for (const key of Object.keys(data)) {
      if (key === "$schema") continue;
      const existing = keysByLocale[locale].get(key);
      if (existing) {
        errors.push(`Duplicate key "${key}" in ${rel} (already in ${existing})`);
      } else {
        keysByLocale[locale].set(key, rel);
      }
    }
  }
}

const enKeys = keysByLocale.en ?? new Map();
const nlKeys = keysByLocale.nl ?? new Map();
for (const key of enKeys.keys()) {
  if (!nlKeys.has(key)) errors.push(`Key "${key}" exists in en but is missing in nl`);
}
for (const key of nlKeys.keys()) {
  if (!enKeys.has(key)) errors.push(`Key "${key}" exists in nl but is missing in en`);
}

if (errors.length > 0) {
  console.error(`✖ Message validation failed (${errors.length} issue(s)):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.info(
  `✔ Messages valid: ${enKeys.size} keys × ${LOCALES.length} locales across ${DOMAINS.length} domains.`,
);
