import type { TranslationKey } from "@runsheet/i18n";
import {
  isReservedWorkspaceSlug,
  workspaceNameSchema,
  workspaceSlugSchema,
  z,
} from "@runsheet/validation";

type Translate = (key: TranslationKey) => string;

/** Builds the validation schema for the create-workspace form. */
export const createWorkspaceFormSchema = (t: Translate) =>
  z.object({
    name: z.string().superRefine((value, ctx) => {
      const result = workspaceNameSchema.safeParse(value);
      if (result.success) return;
      const issue = result.error.issues[0];
      ctx.addIssue({
        code: "custom",
        message:
          issue?.code === "too_small"
            ? t("workspaces.create.errors.nameRequired")
            : t("workspaces.create.errors.nameInvalid"),
      });
    }),
    slug: z.string().superRefine((value, ctx) => {
      const trimmed = value.trim();
      if (trimmed.length === 0) {
        ctx.addIssue({
          code: "custom",
          message: t("workspaces.create.errors.slugRequired"),
        });
        return;
      }
      if (!workspaceSlugSchema.safeParse(trimmed).success) {
        ctx.addIssue({
          code: "custom",
          message: t("workspaces.create.errors.slugInvalid"),
        });
        return;
      }
      if (isReservedWorkspaceSlug(trimmed)) {
        ctx.addIssue({
          code: "custom",
          message: t("workspaces.create.errors.slugReserved"),
        });
      }
    }),
  });
