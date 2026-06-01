import type { Repositories, User } from "@runsheet/database";
import { logger } from "@runsheet/observability";

export type BillingRecipient = Pick<User, "id" | "email" | "language">;

/** Resolves the active Owner user who receives workspace billing emails. */
export const resolveBillingEmailRecipient = async (
  repos: Repositories,
  workspaceId: string,
): Promise<BillingRecipient | null> => {
  const ownerRole = await repos.roles.findByScopeAndKey({
    scope: "workspace",
    key: "owner",
  });
  if (!ownerRole) {
    logMissingBillingRecipient(workspaceId, "owner_role_missing");
    return null;
  }

  const memberships = await repos.workspaceMemberships.listForWorkspace({
    workspaceId,
    statuses: ["active"],
  });
  const owner = memberships.find(
    (membership) => membership.roleId === ownerRole.id,
  );
  if (!owner) {
    logMissingBillingRecipient(workspaceId, "owner_membership_missing");
    return null;
  }

  const user = await repos.users.findById(owner.userId);
  if (!user) {
    logMissingBillingRecipient(workspaceId, "owner_user_missing");
    return null;
  }
  return {
    id: user.id,
    email: user.email,
    language: user.language,
  };
};

const logMissingBillingRecipient = (
  workspaceId: string,
  reason: string,
): void => {
  logger.warn({
    workspace_id: workspaceId,
    reason,
    msg: "billing.email_recipient_missing",
  });
};
