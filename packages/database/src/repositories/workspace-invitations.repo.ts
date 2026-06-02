import type { DbClient } from "../types";
import { createWorkspaceInvitationConnectionRepository } from "./workspace-invitations/connection";
import { createWorkspaceInvitationCountRepository } from "./workspace-invitations/counts";
import { createWorkspaceInvitationReadRepository } from "./workspace-invitations/read";
import { createWorkspaceInvitationWriteRepository } from "./workspace-invitations/write";

/** Repository factory for the `workspace_invitations` table. */
export const createWorkspaceInvitationsRepository = (db: DbClient) => ({
  ...createWorkspaceInvitationWriteRepository(db),
  ...createWorkspaceInvitationReadRepository(db),
  ...createWorkspaceInvitationCountRepository(db),
  ...createWorkspaceInvitationConnectionRepository(db),
});

export type WorkspaceInvitationsRepository = ReturnType<
  typeof createWorkspaceInvitationsRepository
>;

export type {
  CreateInvitationInput,
  WorkspaceInvitationConnectionPage,
} from "./workspace-invitations/types";
