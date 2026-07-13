import { createHash } from "node:crypto";
import type { MutationReceipt, Repositories } from "@runsheet/database";
import { uniqueViolationConstraint } from "@/core/db/errors";
import { ApiError } from "@/core/errors/api-error";

/** The workspace-scoped unique index on mutation receipts (see schema). */
const RECEIPT_UNIQUE_CONSTRAINT =
  "mutation_receipts_workspace_operation_unique";

export type AttendeeIdempotencyOutcome = {
  attendeeId: string;
  /** True when a receipt short-circuited the work (the operation already applied). */
  replayed: boolean;
};

export type AttendeeIdempotencyArgs = {
  repos: Repositories;
  /** Always derived server-side from the loaded attendee/event, never client input. */
  workspaceId: string;
  userId: string;
  clientOperationId: string | null | undefined;
  operationType: string;
  /**
   * The operation's identity for replay comparison: mutation args + parsed input
   * EXCLUDING `clientOperationId` itself (and `expectedVersion` for update), so a
   * replay hashes byte-identically. JSON-shaped values only.
   */
  payload: unknown;
};

/**
 * Runs attendee mutation work exactly once per (workspace, clientOperationId).
 *
 * Must be called inside the caller's transaction with the tx-scoped `repos`, so
 * the receipt commits (or rolls back) atomically with the work. Without an
 * operation id the work simply runs. With one: an existing receipt with a
 * matching payload hash replays (work is skipped); a hash mismatch is a
 * CONFLICT; otherwise the work runs and the receipt is inserted after it.
 *
 * A concurrent duplicate that loses the receipt-insert race raises a unique
 * violation which aborts the whole transaction; wrap the transaction call in
 * `withAttendeeIdempotencyRace` to resolve that race to a replay/conflict.
 */
export const runWithAttendeeIdempotency = async (
  args: AttendeeIdempotencyArgs,
  work: () => Promise<{ attendeeId: string }>,
): Promise<AttendeeIdempotencyOutcome> => {
  const { clientOperationId } = args;
  if (clientOperationId == null) {
    const { attendeeId } = await work();
    return { attendeeId, replayed: false };
  }

  const payloadHash = hashOperationPayload(args.operationType, args.payload);
  const existing = await args.repos.mutationReceipts.findByOperationId({
    workspaceId: args.workspaceId,
    clientOperationId,
  });
  if (existing) return replayFromReceipt(existing, payloadHash);

  const { attendeeId } = await work();
  await args.repos.mutationReceipts.insert({
    workspaceId: args.workspaceId,
    userId: args.userId,
    clientOperationId,
    operationType: args.operationType,
    payloadHash,
    attendeeId,
  });
  return { attendeeId, replayed: false };
};

/**
 * Runs the mutation's transaction (`runTx` must resolve to the
 * `runWithAttendeeIdempotency` outcome) and resolves a lost receipt-insert race:
 * when the transaction aborted on the receipts unique index, the winning receipt
 * is re-read outside the rolled-back transaction and mapped to the standard
 * replay/conflict outcome. Any other error propagates unchanged. `args.repos`
 * must be the root (non-transaction) repositories.
 */
export const withAttendeeIdempotencyRace = async (
  args: AttendeeIdempotencyArgs,
  runTx: () => Promise<AttendeeIdempotencyOutcome>,
): Promise<AttendeeIdempotencyOutcome> => {
  try {
    return await runTx();
  } catch (err) {
    const raced = await receiptRaceOutcome(err, args);
    if (raced) return raced;
    throw err;
  }
};

const receiptRaceOutcome = async (
  err: unknown,
  args: AttendeeIdempotencyArgs,
): Promise<AttendeeIdempotencyOutcome | null> => {
  const { clientOperationId } = args;
  if (clientOperationId == null) return null;
  if (uniqueViolationConstraint(err) !== RECEIPT_UNIQUE_CONSTRAINT) return null;
  const receipt = await args.repos.mutationReceipts.findByOperationId({
    workspaceId: args.workspaceId,
    clientOperationId,
  });
  if (!receipt) return null;
  return replayFromReceipt(
    receipt,
    hashOperationPayload(args.operationType, args.payload),
  );
};

const replayFromReceipt = (
  receipt: MutationReceipt,
  payloadHash: string,
): AttendeeIdempotencyOutcome => {
  if (receipt.payloadHash !== payloadHash) {
    throw new ApiError(
      "CONFLICT",
      "Operation id was reused with a different payload",
      {
        exposeDetails: true,
        details: { reason: "IDEMPOTENCY_PAYLOAD_MISMATCH" },
      },
    );
  }
  if (receipt.attendeeId === null) {
    // Receipts are inserted in the same transaction as the work, with the
    // work's attendee id — a null here means the receipt writer broke that.
    throw new ApiError(
      "INTERNAL_SERVER_ERROR",
      "Mutation receipt is missing its attendee",
    );
  }
  return { attendeeId: receipt.attendeeId, replayed: true };
};

/**
 * sha256 hex over the canonical serialization of the operation identity. The
 * operation type is part of the material so reusing an operation id across
 * different mutations can never masquerade as a replay.
 */
export const hashOperationPayload = (
  operationType: string,
  payload: unknown,
): string =>
  createHash("sha256")
    .update(canonicalJson({ operationType, payload }))
    .digest("hex");

/**
 * Deterministic JSON serialization: JSON.stringify semantics with object keys
 * sorted recursively, so equal JSON-shaped values always produce equal strings.
 * Throws on a top-level value JSON.stringify would drop (undefined, function).
 */
export const canonicalJson = (value: unknown): string => {
  const json = stringifyCanonical(value);
  if (json === undefined) {
    throw new ApiError(
      "INTERNAL_SERVER_ERROR",
      "Cannot canonicalize a non-JSON value",
    );
  }
  return json;
};

const stringifyCanonical = (value: unknown): string | undefined => {
  if (value === null) return "null";
  if (Array.isArray(value)) {
    // JSON semantics: undefined array entries serialize as null.
    return `[${value.map((entry) => stringifyCanonical(entry) ?? "null").join(",")}]`;
  }
  if (typeof value === "object") {
    // JSON semantics: undefined-valued keys are dropped; remaining keys sorted.
    const entries = Object.entries(value as Record<string, unknown>)
      .map(([key, entry]) => [key, stringifyCanonical(entry)] as const)
      .filter(
        (pair): pair is readonly [string, string] => pair[1] !== undefined,
      )
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries
      .map(([key, entry]) => `${JSON.stringify(key)}:${entry}`)
      .join(",")}}`;
  }
  // string | number | boolean → JSON literal; undefined/function/symbol → undefined.
  return JSON.stringify(value);
};
