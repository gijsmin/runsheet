import type { MutationResolvers } from "@generated/resolvers";
import type { Repositories, Role } from "@runsheet/database";
import { buildInviteUrl } from "@runsheet/email/build-url";
import { inviteWorkspaceMemberInputSchema } from "@runsheet/validation";
import { env } from "@/app/config";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { normalizeEmail } from "@/modules/auth/helpers/email";
import {
  assertPlanLimitAllowed,
  canInviteWorkspaceUser,
  recomputeOverLimit,
} from "@/modules/billing/entitlements";
import { enqueueEmail } from "@/modules/email/outbox/enqueue";
import { publishEmailSendRequested } from "@/modules/email/outbox/publish-email-send-requested";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { assertInvariant } from "../helpers/assertions";
import {
  recordWorkspaceInvitationRevoked,
  recordWorkspaceMemberInvited,
} from "../invitations/activity";
import { INVITATION_EXPIRY_DAYS } from "../invitations/constants";
import { validateInvitationEventGrants } from "../invitations/event-grants";
import { toWorkspaceInvitationParent } from "../invitations/mapper";
import { publishWorkspaceMemberInvited } from "../invitations/publish-invited-event";
import {
  generateInvitationToken,
  hashInvitationToken,
} from "../invitations/token";
import { assertCallerCanAssignOwnerRole } from "../members/owner-target";
import { assertCallerCanAssignWorkspaceRole } from "../roles/assignability";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const buildInviterName = (inviter: {
  firstName: string | null;
  lastName: string | null;
  email: string;
}): string => {
  const parts = [inviter.firstName, inviter.lastName].filter(
    (part): part is string => typeof part === "string" && part.length > 0,
  );
  return parts.length > 0 ? parts.join(" ") : inviter.email;
};

/** Creates a workspace invitation. Race-safely revokes any prior active invite for the same email/workspace, then inserts a fresh hashed-token row. */
export const inviteWorkspaceMemberResolver: NonNullable<
  MutationResolvers["inviteWorkspaceMember"]
> = async (_parent, { workspaceId, input }, ctx) => {
  const access = await requireWorkspacePermission(
    ctx,
    workspaceId,
    "workspace.members.invite",
  );
  const parsed = parseInput(inviteWorkspaceMemberInputSchema, input);
  const normalizedEmail = normalizeEmail(parsed.email);

  const { role, owner } = await loadInviteRoles(
    ctx.repos,
    workspaceId,
    parsed.roleId,
  );

  assertCallerCanAssignOwnerRole({
    callerRoleId: access.membership.roleId,
    nextRoleId: role.id,
    ownerRoleId: owner.id,
  });
  assertCallerCanAssignWorkspaceRole({ caller: access, role });

  await assertInviteeIsNotActiveMember(ctx.repos, {
    workspaceId,
    normalizedEmail,
  });

  const inviter = await ctx.repos.users.findById(access.membership.userId);
  assertInvariant(inviter, "Inviter user missing");
  const workspace = await ctx.repos.workspaces.findById(workspaceId);
  assertInvariant(workspace, "Workspace missing");

  const now = new Date();
  const eventGrants = await validateInvitationEventGrants(ctx, {
    workspaceId,
    actorUserId: access.membership.userId,
    grants: parsed.eventGrants,
    grantedAt: now,
  });
  const expiresAt = new Date(
    now.getTime() + INVITATION_EXPIRY_DAYS * MS_PER_DAY,
  );
  const rawToken = generateInvitationToken();
  const tokenHash = hashInvitationToken(rawToken);
  const dashboardOrigin = env.dashboardOrigins[0] ?? "http://localhost:3300";
  const inviteUrl = buildInviteUrl(dashboardOrigin, rawToken);
  const inviterName = buildInviterName(inviter);

  const { invitation, deduped, emailOutboxId } = await ctx.db.transaction(
    async ({ repos }) => {
      await repos.workspaceMemberships.lockWorkspaceMemberships(workspaceId);
      assertPlanLimitAllowed(await canInviteWorkspaceUser(repos, workspaceId), {
        workspaceId,
      });

      const existing = await repos.workspaceInvitations.findActiveByEmail({
        workspaceId,
        normalizedEmail,
        now,
      });
      if (existing) {
        const revoked = await repos.workspaceInvitations.markRevokedIfPending({
          id: existing.id,
          revokedAt: now,
        });
        if (revoked) {
          await recordWorkspaceInvitationRevoked(repos, {
            workspaceId,
            actorUserId: access.membership.userId,
            invitationId: existing.id,
            reason: "superseded_by_resend",
          });
        }
      }

      const inserted = await repos.workspaceInvitations.create({
        workspaceId,
        email: normalizedEmail,
        roleId: role.id,
        tokenHash,
        invitedBy: access.membership.userId,
        eventGrants,
        expiresAt,
      });

      await recordWorkspaceMemberInvited(repos, {
        workspaceId,
        actorUserId: access.membership.userId,
        invitationId: inserted.id,
        invitedEmail: normalizedEmail,
        roleId: role.id,
        expiresAt,
        eventGrants: eventGrants.map((grant) => ({
          eventId: grant.eventId,
          roleId: grant.roleId,
        })),
      });

      const emailResult = await enqueueEmail(repos, env.email, {
        to: normalizedEmail,
        input: {
          templateKey: "system.workspace_invitation.v1",
          inviterName,
          inviterEmail: inviter.email,
          workspaceName: workspace.name,
          roleName: role.name,
          ...(role.description ? { roleDescription: role.description } : {}),
          inviteUrl,
          expiresAt,
        },
        metadata: {
          workspaceId,
          invitationId: inserted.id,
          source: "system",
          criticality: "critical",
        },
      });
      const emailDeduped =
        emailResult.status === "queued" ? emailResult.deduped : true;

      await recomputeOverLimit(repos, workspaceId);
      return {
        invitation: inserted,
        deduped: emailDeduped,
        emailOutboxId:
          emailResult.status === "queued" ? emailResult.id : undefined,
      };
    },
  );

  // Non-durable additive event, published best-effort AFTER commit. Failures
  // are logged, never thrown — see publish-invited-event.ts.
  await publishWorkspaceMemberInvited(ctx.pubsub, {
    workspaceId,
    invitationId: invitation.id,
    correlationId: ctx.requestId,
    ...(ctx.session ? { actorId: ctx.session.userId } : {}),
  });

  // Best-effort post-commit trigger over the durable invitation email outbox
  // row. There is no poller fallback.
  if (emailOutboxId) {
    await publishEmailSendRequested(ctx.pubsub, {
      outboxId: emailOutboxId,
      workspaceId,
      correlationId: ctx.requestId,
      ...(ctx.session ? { actorId: ctx.session.userId } : {}),
    });
  }

  return {
    invitation: toWorkspaceInvitationParent(invitation, now),
    emailSent: !deduped,
  };
};

const loadInviteRoles = async (
  repos: Repositories,
  workspaceId: string,
  roleId: string,
): Promise<{ role: Role; owner: Role }> => {
  const [role, owner] = await Promise.all([
    repos.roles.findById(roleId),
    repos.roles.findByScopeAndKey({
      scope: "workspace",
      key: "owner",
    }),
  ]);
  validateInvitedRole(role, workspaceId);
  assertInvariant(owner, "System Owner role missing");
  return { role, owner };
};

function validateInvitedRole(
  role: Role | null,
  workspaceId: string,
): asserts role is Role {
  if (!role) throw new ApiError("INVALID_INPUT", "Role not found");
  if (role.scope !== "workspace") {
    throw new ApiError("INVALID_INPUT", "Role must be workspace-scoped");
  }
  if (role.deletedAt !== null) {
    throw new ApiError("INVALID_INPUT", "Role is deleted");
  }
  if (role.workspaceId !== null && role.workspaceId !== workspaceId) {
    throw new ApiError(
      "INVALID_INPUT",
      "Role belongs to a different workspace",
    );
  }
}

const assertInviteeIsNotActiveMember = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    normalizedEmail: string;
  },
): Promise<void> => {
  const alreadyMember =
    await repos.workspaceMemberships.existsActiveByEmailInWorkspace(args);
  if (alreadyMember) {
    throw new ApiError(
      "CONFLICT",
      "User is already an active member of this workspace",
    );
  }
};
