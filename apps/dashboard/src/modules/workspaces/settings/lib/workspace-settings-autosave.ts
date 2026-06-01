import {
  isReservedWorkspaceSlug,
  workspaceNameSchema,
  workspaceSlugSchema,
} from "@runsheet/validation";

export type WorkspaceSettingsField = "name" | "slug";

export type WorkspaceSettingsUpdateInput = {
  name?: string | null;
  slug?: string | null;
};

export type WorkspaceSettingsAutosaveDecision =
  | {
      field: WorkspaceSettingsField;
      kind: "noop";
      value: string;
    }
  | {
      field: WorkspaceSettingsField;
      kind: "invalid";
      messageKey:
        | "workspaceSettings.errors.nameInvalid"
        | "workspaceSettings.errors.slugInvalid"
        | "workspaceSettings.errors.slugReserved";
      value: string;
    }
  | {
      field: WorkspaceSettingsField;
      input: WorkspaceSettingsUpdateInput;
      kind: "save";
      value: string;
    };

type WorkspaceSettingsAutosaveInput = {
  draftValue: string;
  field: WorkspaceSettingsField;
  savedValue: string;
};

type SlugConfirmationInput = {
  draftSlug: string;
  savedSlug: string;
};

/** Computes whether a workspace settings field should autosave and with which payload. */
export const getWorkspaceSettingsAutosaveDecision = ({
  draftValue,
  field,
  savedValue,
}: WorkspaceSettingsAutosaveInput): WorkspaceSettingsAutosaveDecision => {
  const value = draftValue.trim();
  if (value === savedValue.trim()) {
    return { field, kind: "noop", value };
  }

  if (field === "name") {
    const parsed = workspaceNameSchema.safeParse(value);
    if (!parsed.success) {
      return {
        field,
        kind: "invalid",
        messageKey: "workspaceSettings.errors.nameInvalid",
        value,
      };
    }
    return { field, input: { name: parsed.data }, kind: "save", value };
  }

  const parsed = workspaceSlugSchema.safeParse(value);
  if (!parsed.success) {
    return {
      field,
      kind: "invalid",
      messageKey: "workspaceSettings.errors.slugInvalid",
      value,
    };
  }
  if (isReservedWorkspaceSlug(parsed.data)) {
    return {
      field,
      kind: "invalid",
      messageKey: "workspaceSettings.errors.slugReserved",
      value,
    };
  }
  return { field, input: { slug: parsed.data }, kind: "save", value };
};

/** Returns true when a valid changed slug should ask for URL-change confirmation. */
export const shouldOpenWorkspaceSlugChangeDialog = ({
  draftSlug,
  savedSlug,
}: SlugConfirmationInput): boolean => {
  const decision = getWorkspaceSettingsAutosaveDecision({
    draftValue: draftSlug,
    field: "slug",
    savedValue: savedSlug,
  });

  return decision.kind === "save";
};
