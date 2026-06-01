import type {
  UpdateWorkspaceInput,
  WorkspaceStartOfWeek,
} from "@runsheet/database";

/** Builds a workspace update patch, trimming name and forwarding only defined keys. */
export const buildWorkspacePatch = (input: {
  name?: string | undefined;
  slug?: string | undefined;
  defaultTimezone?: string | null | undefined;
  defaultLocale?: string | null | undefined;
  startOfWeek?: WorkspaceStartOfWeek | null | undefined;
}): UpdateWorkspaceInput => {
  const patch: UpdateWorkspaceInput = {};
  if (input.name !== undefined) patch.name = input.name.trim();
  if (input.slug !== undefined) patch.slug = input.slug;
  if (input.defaultTimezone !== undefined) {
    patch.defaultTimezone = input.defaultTimezone;
  }
  if (input.defaultLocale !== undefined)
    patch.defaultLocale = input.defaultLocale;
  if (input.startOfWeek !== undefined) patch.startOfWeek = input.startOfWeek;
  return patch;
};
