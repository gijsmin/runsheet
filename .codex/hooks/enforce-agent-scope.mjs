#!/usr/bin/env node
// PreToolUse(Edit|Write): keep a lane-restricted implementer agent inside its
// file-ownership lane (see docs/ai/agents/parallel-coordination.md).
//
// Behavior:
// - No-op (exit 0) for the main session, unknown agents, and refactor-cleanup.
// - Block (exit 2) when a lane-restricted agent edits outside its lane.
// - Fail open (exit 0) on any parse/runtime error so a bug never wedges a session.
import { relative, isAbsolute } from "node:path";

const allow = () => process.exit(0);

if (process.env.CLAUDE_DISABLE_RUNSHEET_HOOKS === "1") allow();

// agent_type -> predicate(relPosixPath) => true when the edit is allowed.
const LANES = {
  "runsheet-backend-implementer": (p) =>
    (p.startsWith("apps/api/") && !p.startsWith("apps/api/generated/")) ||
    p.startsWith("packages/database/src/schema/") ||
    p.startsWith("packages/database/src/enums/") ||
    p.startsWith("packages/database/src/repositories/") ||
    p.startsWith("packages/validation/src/"),
  "runsheet-frontend-implementer": (p) =>
    p.startsWith("apps/dashboard/src/") ||
    p.startsWith("packages/ui/") ||
    p.startsWith("packages/i18n/"),
  "runsheet-worker-async-implementer": (p) =>
    p.startsWith("apps/worker/") ||
    p.startsWith("packages/pubsub/") ||
    p.startsWith("packages/events/") ||
    p.startsWith("packages/billing/src/outbox/") ||
    p.startsWith("packages/billing/src/over-limit/") ||
    p.startsWith("packages/email/src/outbox/") ||
    p.startsWith("packages/email/src/provider/"),
  "runsheet-graphql-codegen-implementer": (p) =>
    p.startsWith("apps/api/schema/") || p.startsWith("apps/dashboard/src/graphql/"),
  "runsheet-test-implementer": (p) =>
    p.endsWith(".test.ts") ||
    p.endsWith(".integration.test.ts") ||
    /^apps\/[^/]+\/test\//.test(p),
  "runsheet-task-planner": (p) => p.startsWith("docs/tasks/"),
  "runsheet-orchestrator": (p) => p.startsWith("docs/specs/"),
};

const readStdin = async () => {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
};

try {
  const data = JSON.parse(await readStdin());
  const agent = data.agent_type;
  const lane = agent && LANES[agent];
  if (!lane) allow(); // main session, unknown agent, or refactor-cleanup

  const filePath = data.tool_input?.file_path;
  if (!filePath) allow();

  const cwd = data.cwd || process.cwd();
  const rel = (isAbsolute(filePath) ? relative(cwd, filePath) : filePath)
    .split("\\")
    .join("/");

  if (lane(rel)) allow();

  process.stderr.write(
    `BLOCKED: ${agent} may not edit "${rel}" — it is outside this agent's file-ownership lane ` +
      `(see docs/ai/agents/parallel-coordination.md). Escalate or hand off; do not work around this.\n`,
  );
  process.exit(2);
} catch {
  allow(); // fail open on any error
}
