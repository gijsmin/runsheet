import type { DbClient } from "../types";
import { createTemplateAssignmentReadRepository } from "./template-assignments/read";
import { createTemplateAssignmentWriteRepository } from "./template-assignments/write";

export type {
  TemplateAssignmentSlot,
  UpsertTemplateAssignmentInput,
} from "./template-assignments/types";

export type TemplateAssignmentsRepository = ReturnType<
  typeof createTemplateAssignmentsRepository
>;

/** Repository factory for the `template_assignments` table. */
export const createTemplateAssignmentsRepository = (db: DbClient) => ({
  ...createTemplateAssignmentWriteRepository(db),
  ...createTemplateAssignmentReadRepository(db),
});
