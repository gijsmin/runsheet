import type { DbClient } from "../types";
import { createWorkspaceMembershipBatchRepository } from "./workspace-memberships/batches";
import { createWorkspaceMembershipCoreRepository } from "./workspace-memberships/core";
import {
  createWorkspaceMembershipRoleAssignmentRepository,
  roleAssignmentKey,
} from "./workspace-memberships/role-assignments";
import { createWorkspaceMembershipUserListRepository } from "./workspace-memberships/user-lists";

export type WorkspaceMembershipsRepository = ReturnType<
  typeof createWorkspaceMembershipsRepository
>;

export type {
  WorkspaceMembershipConnectionPage,
  WorkspaceMembershipEventAccessRow,
  WorkspaceRoleAssignmentKey,
} from "./workspace-memberships/types";

export { roleAssignmentKey };

/** Repository factory for the `workspace_memberships` table. */
export const createWorkspaceMembershipsRepository = (db: DbClient) => ({
  ...createWorkspaceMembershipCoreRepository(db),
  ...createWorkspaceMembershipBatchRepository(db),
  ...createWorkspaceMembershipRoleAssignmentRepository(db),
  ...createWorkspaceMembershipUserListRepository(db),
});
