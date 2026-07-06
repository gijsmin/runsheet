import type { QueryResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import {
  canViewLinkedFile,
  canViewTemplateMediaFile,
  isUploadedVisibleFile,
} from "../helpers/visibility";
import { isFileWorkspaceDeactivated } from "../helpers/workspace-status";
import { toFileParent } from "../mapper";

export const fileResolver: NonNullable<QueryResolvers["file"]> = async (
  _parent,
  { id },
  ctx,
) => {
  requireAuth(ctx);

  const file = await ctx.repos.files.findById(id);
  if (!file) return null;
  if (await isFileWorkspaceDeactivated(ctx.repos, file)) return null;

  if (!isUploadedVisibleFile(file)) {
    return file.uploadedBy === ctx.user.id ? toFileParent(file) : null;
  }

  if (await canViewTemplateMediaFile(ctx, file)) return toFileParent(file);

  const references = await ctx.repos.files.findActiveFileReferences(file.id);
  if (references.length === 0) {
    return file.uploadedBy === ctx.user.id ? toFileParent(file) : null;
  }

  if (await canViewLinkedFile(ctx, references, file)) return toFileParent(file);
  if (file.uploadedBy === ctx.user.id) {
    throw new ApiError("FORBIDDEN", "Missing parent view permission");
  }
  return null;
};
