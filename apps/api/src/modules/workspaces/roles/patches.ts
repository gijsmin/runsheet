import type { UpdateCustomRoleInput } from "@runsheet/database";

/** Builds a role update patch while preserving undefined as "leave unchanged" and explicit null as "clear field". */
export const buildRolePatch = (input: {
  name?: string | undefined;
  description?: string | null | undefined;
}): UpdateCustomRoleInput => {
  const patch: UpdateCustomRoleInput = {};
  if (input.name !== undefined) patch.name = input.name.trim();
  if (input.description !== undefined) {
    patch.description =
      input.description === null ? null : input.description.trim();
  }
  return patch;
};
