import { toWorkspaceSlugBase } from "@runsheet/validation";

type WorkspaceSlugSyncInput = {
  name: string;
  currentSlug: string;
  hasManualSlugEdit: boolean;
};

/** Returns the slug value to show after the workspace name changes. */
export const getWorkspaceSlugAfterNameChange = ({
  name,
  currentSlug,
  hasManualSlugEdit,
}: WorkspaceSlugSyncInput): string => {
  if (hasManualSlugEdit) return currentSlug;
  if (name.trim().length === 0) return "";
  return toWorkspaceSlugBase(name);
};
