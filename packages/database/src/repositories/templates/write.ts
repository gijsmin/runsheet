import { eq } from "drizzle-orm";
import { throwRepoInvariant } from "../../errors";
import { type NewTemplate, templates } from "../../schema";
import type { DbClient } from "../../types";
import type { CreateTemplateInput, UpdateTemplateInput } from "./types";

/** Write-model mutations for creating, updating, and lifecycling templates. */
export const createTemplatesWriteRepository = (db: DbClient) => ({
  create: (input: CreateTemplateInput) =>
    db
      .insert(templates)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "templates",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  update: (id: string, input: UpdateTemplateInput) => {
    const patch: Partial<NewTemplate> = { updatedAt: new Date() };
    if (input.type !== undefined) patch.type = input.type;
    if (input.name !== undefined) patch.name = input.name;
    if (input.description !== undefined) patch.description = input.description;
    if (input.subject !== undefined) patch.subject = input.subject;
    if (input.content !== undefined) patch.content = input.content;
    if (input.styleConfiguration !== undefined) {
      patch.styleConfiguration = input.styleConfiguration;
    }
    if (input.updatedBy !== undefined) patch.updatedBy = input.updatedBy;
    return db
      .update(templates)
      .set(patch)
      .where(eq(templates.id, id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "templates",
            "update",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  setStatus: (args: {
    id: string;
    status: "active" | "archived";
    archivedAt?: Date | null;
    updatedBy?: string | null;
  }) => {
    const patch: Partial<NewTemplate> = {
      status: args.status,
      updatedAt: new Date(),
    };
    if (args.archivedAt !== undefined) patch.archivedAt = args.archivedAt;
    if (args.updatedBy !== undefined) patch.updatedBy = args.updatedBy;
    return db
      .update(templates)
      .set(patch)
      .where(eq(templates.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "templates",
            "setStatus",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  softDelete: (args: { id: string; updatedBy?: string | null }) =>
    db
      .update(templates)
      .set({
        deletedAt: new Date(),
        updatedAt: new Date(),
        ...(args.updatedBy !== undefined ? { updatedBy: args.updatedBy } : {}),
      })
      .where(eq(templates.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "templates",
            "softDelete",
            "update returned no rows",
          );
        }
        return row;
      }),
});
