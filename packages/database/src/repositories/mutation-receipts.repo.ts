import { and, eq } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type MutationReceipt,
  mutationReceipts,
  type NewMutationReceipt,
} from "../schema";
import type { DbClient } from "../types";

export type CreateMutationReceiptInput = Pick<
  NewMutationReceipt,
  | "workspaceId"
  | "userId"
  | "clientOperationId"
  | "operationType"
  | "payloadHash"
  | "attendeeId"
>;

export type MutationReceiptsRepository = ReturnType<
  typeof createMutationReceiptsRepository
>;

/**
 * Repository factory for the `mutation_receipts` table (client-retry replay
 * dedupe). Receipts are only ever inserted inside the mutation's own
 * transaction, so a receipt exists iff the operation's writes committed.
 */
export const createMutationReceiptsRepository = (db: DbClient) => ({
  /** Finds the receipt for a workspace-scoped client operation id, or null. */
  findByOperationId: (args: {
    workspaceId: string;
    clientOperationId: string;
  }): Promise<MutationReceipt | null> =>
    db
      .select()
      .from(mutationReceipts)
      .where(
        and(
          eq(mutationReceipts.workspaceId, args.workspaceId),
          eq(mutationReceipts.clientOperationId, args.clientOperationId),
        ),
      )
      .limit(1)
      .then(([row]) => row ?? null),

  /** Inserts one receipt row; a duplicate operation id raises a unique violation. */
  insert: (input: CreateMutationReceiptInput): Promise<MutationReceipt> =>
    db
      .insert(mutationReceipts)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "mutationReceipts",
            "insert",
            "insert returned no rows",
          );
        }
        return row;
      }),
});
