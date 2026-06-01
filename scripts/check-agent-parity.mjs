#!/usr/bin/env node
// Checks that .claude/agents/*.md and .codex/agents/*.toml stay in sync.
// Hard failures: missing twin, missing name/description, banned/stale phrases.
// Soft warnings: an agent missing a key invariant phrase (does not fail CI).
// No dependencies — plain Node (the repo requires Node >=24).
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const claudeDir = join(root, ".claude", "agents");
const codexDir = join(root, ".codex", "agents");

// Stale tokens that must never appear in any agent file. Extend as needed.
const BANNED_PHRASES = [
  "@/db/enums", // enums live in packages/database/src/enums, imported as @runsheet/database
  "apps/api/src/db/repositories", // repositories live in packages/database/src/repositories
  "apps/api/drizzle.config", // the Drizzle config is packages/database/drizzle.config.ts
  "three allowed scenarios", // stale RTL allowance; dashboard tests are pure-helper only
];

// Soft invariants: agent name -> substrings it should mention (warn only).
const INVARIANTS = {
  "runsheet-worker-async-implementer": ["must not import"],
  "runsheet-backend-implementer": ["workspace isolation"],
};

const failures = [];
const warnings = [];

const parseClaude = (file) => {
  const text = readFileSync(file, "utf8");
  const fm = text.match(/^---\n([\s\S]*?)\n---/);
  const block = fm ? fm[1] : "";
  const name = (block.match(/^name:\s*(.+)$/m) || [])[1]?.trim();
  const description = (block.match(/^description:\s*(.+)$/m) || [])[1]?.trim();
  return { name, description, text };
};

const parseCodex = (file) => {
  const text = readFileSync(file, "utf8");
  const name = (text.match(/^name\s*=\s*"([^"]*)"/m) || [])[1];
  const description = (text.match(/^description\s*=\s*"([^"]*)"/m) || [])[1];
  return { name, description, text };
};

const load = (dir, ext, parse, label) => {
  const map = new Map();
  for (const f of readdirSync(dir).filter((n) => n.endsWith(ext))) {
    const rel = `${label}/${f}`;
    const parsed = parse(join(dir, f));
    if (!parsed.name) {
      failures.push(`${rel}: missing 'name'`);
      continue;
    }
    if (!parsed.description) failures.push(`${rel}: missing/empty 'description'`);
    if (map.has(parsed.name)) failures.push(`${rel}: duplicate agent name '${parsed.name}'`);
    map.set(parsed.name, { file: rel, ...parsed });
  }
  return map;
};

const claude = load(claudeDir, ".md", parseClaude, ".claude/agents");
const codex = load(codexDir, ".toml", parseCodex, ".codex/agents");

// Name-set bijection.
for (const name of claude.keys()) {
  if (!codex.has(name)) failures.push(`.claude/agents has '${name}' but .codex/agents/${name}.toml is missing`);
}
for (const name of codex.keys()) {
  if (!claude.has(name)) failures.push(`.codex/agents has '${name}' but .claude/agents/${name}.md is missing`);
}

// Banned/stale phrases across both trees.
for (const map of [claude, codex]) {
  for (const { file, text } of map.values()) {
    for (const phrase of BANNED_PHRASES) {
      if (text.includes(phrase)) failures.push(`${file}: contains banned/stale phrase "${phrase}"`);
    }
  }
}

// Soft invariants.
for (const [name, subs] of Object.entries(INVARIANTS)) {
  for (const map of [claude, codex]) {
    const entry = map.get(name);
    if (!entry) continue;
    for (const sub of subs) {
      if (!entry.text.toLowerCase().includes(sub.toLowerCase())) {
        warnings.push(`${entry.file}: expected to mention "${sub}"`);
      }
    }
  }
}

for (const w of warnings) console.warn(`AGENT PARITY WARN — ${w}`);

if (failures.length > 0) {
  for (const f of failures) console.error(`AGENT PARITY FAIL — ${f}`);
  console.error(
    `\n${failures.length} parity failure(s). Keep .claude/agents/*.md and .codex/agents/*.toml in sync; see docs/ai/agents/shared-agent-playbook.md.`,
  );
  process.exit(1);
}

console.log(
  `Agent parity OK: ${claude.size} Claude agents <-> ${codex.size} Codex agents, no banned phrases.`,
);
