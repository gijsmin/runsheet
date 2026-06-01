import type { MutationResolvers } from "@generated/resolvers";
import type { Repositories } from "@runsheet/database";
import { env } from "@/app/config";
import { ApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import { toAuthUser } from "@/modules/auth/mapper";
import { publishEmailSendRequested } from "@/modules/email/outbox/publish-email-send-requested";
import { toUser } from "@/modules/users/mapper";
import { AUTH_PROVIDER_GOOGLE, AUTH_PROVIDER_PASSWORD } from "../constants";
import { enqueueGoogleIdentityUnlinkedEmail } from "../helpers/security-email";
import { dashboardOrigin } from "../oauth/redirects";
import { hashProviderAccountIdForLog } from "../oauth/state";

export const disconnectGoogleIdentityResolver: NonNullable<
  MutationResolvers["disconnectGoogleIdentity"]
> = async (_parent, _args, ctx) => {
  requireAuth(ctx);
  const googleIdentity = await ctx.repos.authIdentities.findByUserAndProvider({
    userId: ctx.user.id,
    provider: AUTH_PROVIDER_GOOGLE,
  });
  if (!googleIdentity) {
    return toUser(ctx.user);
  }

  const identities = await ctx.repos.authIdentities.findByUserId(ctx.user.id);
  if (identities.length <= 1) {
    throw new ApiError(
      "LAST_IDENTITY_PROTECTION",
      "Add another sign-in method before disconnecting Google",
    );
  }

  const hasPasswordIdentity = identities.some(
    (identity) => identity.provider === AUTH_PROVIDER_PASSWORD,
  );
  if (!hasPasswordIdentity) {
    await assertNotSoleOwnerWithoutPassword(ctx.repos, ctx.user.id);
  }

  const unlinkedAt = new Date();
  const emailOutboxIds: string[] = [];
  const result = await ctx.db.transaction(async ({ repos }) => {
    const deleted = await repos.authIdentities.deleteByUserAndProvider({
      userId: ctx.user.id,
      provider: AUTH_PROVIDER_GOOGLE,
    });
    if (!deleted) {
      const user = await repos.users.findById(ctx.user.id);
      return { user, deletedProviderAccountId: null };
    }
    const unlinkedEmail = await enqueueGoogleIdentityUnlinkedEmail(
      repos,
      env.email,
      {
        to: ctx.user.email,
        dashboardOrigin: dashboardOrigin(),
        unlinkedAt,
        context: { ip: ctx.request.ip },
        userId: ctx.user.id,
      },
    );
    if (unlinkedEmail.status === "queued") {
      emailOutboxIds.push(unlinkedEmail.id);
    }
    const user = await repos.users.findById(ctx.user.id);
    return {
      user,
      deletedProviderAccountId: deleted.providerAccountId,
    };
  });

  for (const outboxId of emailOutboxIds) {
    await publishEmailSendRequested(ctx.pubsub, {
      outboxId,
      correlationId: ctx.requestId,
      ...(ctx.session ? { actorId: ctx.session.userId } : {}),
    });
  }

  if (result.deletedProviderAccountId) {
    ctx.request.log.info({
      event: "auth.identity_unlinked",
      user_id: ctx.user.id,
      provider: AUTH_PROVIDER_GOOGLE,
      request_id: ctx.requestId,
      provider_account_id_hash: hashProviderAccountIdForLog(
        result.deletedProviderAccountId,
      ),
      msg: "auth.identity_unlinked",
    });
  }

  if (!result.user) return toUser(ctx.user);
  return toUser(toAuthUser(result.user));
};

const assertNotSoleOwnerWithoutPassword = async (
  repos: Repositories,
  userId: string,
): Promise<void> => {
  const ownerRole = await repos.roles.findByScopeAndKey({
    scope: "workspace",
    key: "owner",
  });
  if (!ownerRole) {
    throw new ApiError("INTERNAL_SERVER_ERROR", "Owner role not seeded");
  }
  const ownerMemberships =
    await repos.workspaceMemberships.listActiveOwnerMembershipsByUser({
      userId,
      ownerRoleId: ownerRole.id,
    });
  for (const row of ownerMemberships) {
    const count = await repos.workspaceMemberships.countActiveOwners({
      workspaceId: row.workspace.id,
      ownerRoleId: ownerRole.id,
    });
    if (count <= 1) {
      throw new ApiError(
        "LAST_OWNER_NO_PASSWORD",
        "Add a password before disconnecting Google as the sole workspace Owner",
      );
    }
  }
};
