import { eq } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import { type Item, items, type NewItem } from "../schema";
import type { DbClient } from "../types";
import { nextSortOrderForEvent } from "./items.ordering";
import type { CreateItemInput, UpdateItemInput } from "./items.types";

/** Repository fragment for item creation and lifecycle writes. */
export const createItemsWriteRepository = (db: DbClient) => ({
  /** Inserts an item definition row. */
  create: async (input: CreateItemInput): Promise<Item> =>
    db
      .insert(items)
      .values({
        ...input,
        assignmentScope: input.assignmentScope ?? "attendees",
        quantityLimitMode:
          input.quantityLimitMode ??
          (input.quantityLimit === null || input.quantityLimit === undefined
            ? "unlimited"
            : "total"),
        sortOrder: await nextSortOrderForEvent(db, input.eventId),
      })
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "items",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Updates an item definition's mutable fields; only supplied fields are written. */
  update: (id: string, input: UpdateItemInput): Promise<Item> => {
    const patch: Partial<NewItem> = { updatedAt: new Date() };
    if (input.name !== undefined) patch.name = input.name;
    if (input.description !== undefined) patch.description = input.description;
    if (input.category !== undefined) patch.category = input.category;
    if (input.appliesToMode !== undefined) {
      patch.appliesToMode = input.appliesToMode;
    }
    if (input.assignmentScope !== undefined) {
      patch.assignmentScope = input.assignmentScope;
    }
    if (input.quantityLimitMode !== undefined) {
      patch.quantityLimitMode = input.quantityLimitMode;
    }
    if (input.quantityLimit !== undefined) {
      patch.quantityLimit = input.quantityLimit;
    }
    if (input.color !== undefined) patch.color = input.color;
    if (input.icon !== undefined) patch.icon = input.icon;
    if (input.updatedByUserId !== undefined) {
      patch.updatedByUserId = input.updatedByUserId;
    }
    return db
      .update(items)
      .set(patch)
      .where(eq(items.id, id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "items",
            "update",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  /** Archives an active item definition without renumbering active siblings. */
  archive: (args: {
    id: string;
    archivedAt?: Date;
    updatedByUserId?: string | null;
  }): Promise<Item> =>
    db
      .update(items)
      .set({
        status: "archived",
        archivedAt: args.archivedAt ?? new Date(),
        updatedAt: new Date(),
        ...(args.updatedByUserId !== undefined
          ? { updatedByUserId: args.updatedByUserId }
          : {}),
      })
      .where(eq(items.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "items",
            "archive",
            "update returned no rows",
          );
        }
        return row;
      }),

  /** Restores an archived item definition and appends it to the active sibling order. */
  restore: (args: {
    id: string;
    updatedByUserId?: string | null;
  }): Promise<Item> =>
    db
      .select({ eventId: items.eventId })
      .from(items)
      .where(eq(items.id, args.id))
      .limit(1)
      .then(([current]) => {
        if (!current) {
          return throwRepoInvariant(
            "items",
            "restore",
            "select returned no rows",
          );
        }
        return nextSortOrderForEvent(db, current.eventId);
      })
      .then((sortOrder) =>
        db
          .update(items)
          .set({
            status: "active",
            archivedAt: null,
            sortOrder,
            updatedAt: new Date(),
            ...(args.updatedByUserId !== undefined
              ? { updatedByUserId: args.updatedByUserId }
              : {}),
          })
          .where(eq(items.id, args.id))
          .returning()
          .then(([row]) => {
            if (!row) {
              return throwRepoInvariant(
                "items",
                "restore",
                "update returned no rows",
              );
            }
            return row;
          }),
      ),
});
