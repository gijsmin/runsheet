#!/usr/bin/env node
// PreToolUse(Bash): block clearly destructive commands as defense-in-depth.
// This is best-effort (shell parsing is fragile) and complements Claude Code's
// built-in circuit breakers; OS-level guarantees require sandboxing.
//
// Behavior:
// - Block (exit 2) on a matched destructive pattern.
// - Fail open (exit 0) on any parse/runtime error.
// - `pnpm <script>` invocations are never flagged (the inner rm runs inside pnpm,
//   not as this Bash call), so `pnpm clean:dist` etc. stay allowed.

const allow = () => process.exit(0);

if (process.env.CLAUDE_DISABLE_RUNSHEET_HOOKS === "1") allow();

const readStdin = async () => {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
};

// Protected first path segments — never recursively delete these trees raw.
const PROTECTED_TOPLEVEL = new Set([
  "apps",
  "packages",
  "docs",
  "scripts",
  ".git",
  ".github",
  ".claude",
  ".codex",
  "src",
]);

const stripQuotes = (t) => t.replace(/^['"]|['"]$/g, "");

// A target is dangerous when raw recursive-force removal of it would destroy
// source/config or escape into the filesystem/home.
const isDangerousTarget = (raw) => {
  const t = stripQuotes(raw);
  if (!t || t.startsWith("-")) return false;
  if (["/", "~", "~/", "$HOME", ".", "./", "..", "../", "*"].includes(t)) return true;
  if (t.startsWith("/") || t.startsWith("~") || t.startsWith("$HOME") || t.startsWith("../")) return true;
  if (/(^|\/)\.(git|claude|codex)(\/|$)/.test(t)) return true;
  return PROTECTED_TOPLEVEL.has(t.split("/")[0]);
};

// Does an `rm` segment carry both recursive and force flags?
const rmIsRecursiveForce = (tokens) => {
  const flags = tokens.filter((tok) => /^-[a-zA-Z]+$/.test(tok)).join("");
  return flags.includes("r") && flags.includes("f");
};

const checkRm = (segment) => {
  let tokens = segment.trim().split(/\s+/);
  if (tokens[0] === "sudo") tokens = tokens.slice(1);
  if (tokens[0] !== "rm") return null;
  if (!rmIsRecursiveForce(tokens)) return null;
  const targets = tokens.slice(1).filter((tok) => tok !== "--" && !tok.startsWith("-"));
  const bad = targets.find(isDangerousTarget);
  return bad ? `rm -rf of a protected/dangerous path "${bad}" (use a pnpm clean script for build artifacts)` : null;
};

// Whole-command regex rules.
const REGEX_RULES = [
  { re: /\bgit\s+clean\b[^\n]*-[a-zA-Z]*f/, why: "git clean -f discards untracked files irreversibly" },
  { re: /\bfind\b[^\n]*\s-delete\b/, why: "find -delete removes matched files irreversibly" },
  { re: /\bfind\b[^\n]*-exec\s+rm\b/, why: "find -exec rm removes matched files irreversibly" },
  { re: /\bchmod\s+-[a-zA-Z]*R[a-zA-Z]*\s+(777|000)\b/, why: "recursive chmod 777/000 is destructive" },
  { re: /\bchown\s+-[a-zA-Z]*R[a-zA-Z]*\s+[^\n]*\s(\/|~|\$HOME)/, why: "recursive chown on / or home is destructive" },
  { re: /\bgit\s+push\b[^\n]*(--force(?!-with-lease)|\s-f(\s|$))/, why: "git push --force can overwrite remote history (use --force-with-lease)" },
  { re: /\bdd\b[^\n]*\bof=\/dev\//, why: "dd to a device is destructive" },
  { re: /\bmkfs(\.[a-z0-9]+)?\b/, why: "mkfs formats a filesystem" },
  { re: /:\s*\(\s*\)\s*\{[^}]*\|[^}]*&[^}]*\}\s*;\s*:/, why: "fork bomb" },
];

const blockReason = (command) => {
  for (const seg of command.split(/&&|\|\||;|\||\n/)) {
    const rm = checkRm(seg);
    if (rm) return rm;
  }
  for (const { re, why } of REGEX_RULES) {
    if (re.test(command)) return why;
  }
  return null;
};

try {
  const data = JSON.parse(await readStdin());
  const command = data.tool_input?.command;
  if (typeof command !== "string" || command.length === 0) allow();

  const reason = blockReason(command);
  if (!reason) allow();

  process.stderr.write(
    `BLOCKED: refusing to run a destructive command — ${reason}. ` +
      `If this is intentional, the operator can set CLAUDE_DISABLE_RUNSHEET_HOOKS=1.\n`,
  );
  process.exit(2);
} catch {
  allow(); // fail open on any error
}
