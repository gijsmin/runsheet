import type { File, Repositories } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";

/** Returns true when a workspace-owned file belongs to a deactivated workspace. */
export const isFileWorkspaceDeactivated = async (
  repos: Repositories,
  file: Pick<File, "workspaceId">,
): Promise<boolean> => {
  if (!file.workspaceId) return false;
  const workspace = await repos.workspaces.findById(file.workspaceId);
  return !workspace || workspace.deactivatedAt !== null;
};

/** Prevents file state changes through uploader-owned paths after workspace deactivation. */
export const assertFileWorkspaceActive = async (
  repos: Repositories,
  file: Pick<File, "workspaceId">,
): Promise<void> => {
  if (await isFileWorkspaceDeactivated(repos, file)) {
    throw new ApiError("NOT_FOUND", "File not found");
  }
};
