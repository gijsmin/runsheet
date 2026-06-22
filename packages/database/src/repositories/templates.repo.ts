import type { DbClient } from "../types";
import { createTemplatesReadRepository } from "./templates/read";
import { createTemplatesWriteRepository } from "./templates/write";

export type {
  CreateTemplateInput,
  ListTemplatesFilter,
  TemplateReferenceCount,
  UpdateTemplateInput,
} from "./templates/types";

export type TemplatesRepository = ReturnType<typeof createTemplatesRepository>;

/** Repository factory for the `templates` table. */
export const createTemplatesRepository = (db: DbClient) => ({
  ...createTemplatesWriteRepository(db),
  ...createTemplatesReadRepository(db),
});
