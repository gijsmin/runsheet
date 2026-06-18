import type { MutationResolvers } from "@generated/resolvers";
import type { Repositories, Workspace } from "@runsheet/database";
import { buildDashboardUrl } from "@runsheet/email/build-url";
import { logger } from "@runsheet/observability";
import { createWorkspaceInputSchema } from "@runsheet/validation";
import { env } from "@/app/config";
import { mapUniqueViolation } from "@/core/db/errors";
import { ApiError, throwApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import type { AuthUser } from "@/modules/auth/types";
import { enqueueEmail } from "@/modules/email/outbox/enqueue";
import { publishEmailSendRequested } from "@/modules/email/outbox/publish-email-send-requested";
import { assertInvariant } from "../helpers/assertions";
import { isReservedWorkspaceSlug } from "../helpers/reserved-slugs";
import { recordWorkspaceCreated } from "../workspace/activity";
import { toGraphQLWorkspace } from "../workspace/mapper";
import { workspaceSlugCandidates } from "../workspace/slug";

const MAX_SLUG_ATTEMPTS = 5;

/** Creates a workspace, the caller's Owner membership, and a `workspace.created` activity row in one transaction. */
export const createWorkspaceResolver: NonNullable<
  MutationResolvers["createWorkspace"]
> = async (_parent, { input }, ctx) => {
  requireAuth(ctx);
  const parsed = parseInput(createWorkspaceInputSchema, input);

  // The schema enforces shape/length/regex only. Reserved check happens here
  // so SLUG_RESERVED is distinguishable from INVALID_INPUT and never
  // collapses into a generic Zod issue.
  if (parsed.slug !== undefined && isReservedWorkspaceSlug(parsed.slug)) {
    throwApiError("SLUG_RESERVED", "Workspace slug is reserved", {
      path: ["slug"],
    });
  }

  const owner = await ctx.repos.roles.findByScopeAndKey({
    scope: "workspace",
    key: "owner",
  });
  assertInvariant(owner, "System Owner role missing");

  const { workspace, welcomeEmailOutboxId } = await ctx.db.transaction(
    async ({ repos }) => {
      // Detect the user's first workspace BEFORE inserting their owner
      // membership, so the row created below does not count against the check.
      const isFirstWorkspace =
        !(await repos.workspaceMemberships.existsAnyByUser(ctx.user.id));

      const created = parsed.slug
        ? await insertWithSuppliedSlug(repos, parsed.name, parsed.slug)
        : await insertWithDerivedSlug(repos, parsed.name);

      await repos.workspaceBilling.createFreeForWorkspace({
        workspaceId: created.id,
      });

      const now = new Date();
      await repos.workspaceMemberships.create({
        workspaceId: created.id,
        userId: ctx.user.id,
        roleId: owner.id,
        status: "active",
        joinedAt: now,
        invitedBy: null,
      });

      await recordWorkspaceCreated(repos, {
        workspaceId: created.id,
        actorUserId: ctx.user.id,
        workspaceName: created.name,
      });

      const welcomeEmailOutboxId = isFirstWorkspace
        ? await enqueueWelcomeEmail(repos, {
            workspace: created,
            user: ctx.user,
          })
        : undefined;

      return { workspace: created, welcomeEmailOutboxId };
    },
  );

  // Best-effort post-commit trigger over the durable welcome-email outbox row;
  // a missed publish is reconciled by the WP-01 backstop poller.
  if (welcomeEmailOutboxId) {
    await publishEmailSendRequested(ctx.pubsub, {
      outboxId: welcomeEmailOutboxId,
      workspaceId: workspace.id,
      correlationId: ctx.requestId,
      ...(ctx.session ? { actorId: ctx.session.userId } : {}),
    });
  }

  return toGraphQLWorkspace(workspace);
};

/**
 * Enqueues the first-workspace welcome email best-effort: a render or insert
 * failure is logged and swallowed so it never rolls back workspace creation
 * (the email is non-critical onboarding, unlike invitation/security mail).
 * Returns the queued outbox row id for the post-commit publish trigger, or
 * undefined when the user opted out of the email or the enqueue failed.
 */
const enqueueWelcomeEmail = async (
  repos: Repositories,
  args: { workspace: Workspace; user: AuthUser },
): Promise<string | undefined> => {
  try {
    const result = await enqueueEmail(repos, env.email, {
      to: args.user.email,
      recipientUserId: args.user.id,
      input: {
        templateKey: "system.workspace_ready.v1",
        locale: args.user.language,
        firstName: welcomeFirstName(args.user),
        workspaceName: args.workspace.name,
        dashboardUrl: buildDashboardUrl(
          env.email.dashboardOrigin,
          `/${args.workspace.slug}/events`,
        ),
      },
      metadata: {
        workspaceId: args.workspace.id,
        source: "system",
        criticality: "best_effort",
      },
    });
    return result.status === "queued" ? result.id : undefined;
  } catch (err) {
    logger.warn({
      workspace_id: args.workspace.id,
      reason: err instanceof Error && err.name ? err.name : "Error",
      msg: "workspaces.welcome_email_enqueue_failed",
    });
    return undefined;
  }
};

/** Builds the non-empty first name the welcome template requires, falling back through last name to a neutral greeting. */
const welcomeFirstName = (
  user: Pick<AuthUser, "firstName" | "lastName">,
): string => {
  const firstName = user.firstName?.trim();
  if (firstName) return firstName;
  const lastNameToken = user.lastName?.trim().split(/\s+/)[0];
  if (lastNameToken) return lastNameToken;
  return "there";
};

/**
 * Inserts a workspace with a user-supplied slug. Unique-violation maps to a
 * typed `SLUG_TAKEN`; no retry — the user picked the slug and the dashboard
 * form surfaces the typed code inline.
 */
const insertWithSuppliedSlug = async (
  repos: Repositories,
  name: string,
  slug: string,
): Promise<Workspace> => {
  try {
    return await repos.workspaces.create({ name, slug });
  } catch (err) {
    throw (
      mapUniqueViolation(err, {
        code: "SLUG_TAKEN",
        message: "Workspace slug is already in use",
        path: ["slug"],
      }) ?? err
    );
  }
};

/**
 * Inserts a workspace whose slug is derived from `name`. Existing-collision
 * retries use a `-N` suffix; derived slugs that happen to collide with a
 * reserved value (e.g. name `"API"` → `"api"`) are treated as collisions and
 * fall through to the suffix attempt rather than failing the user. Uses
 * `INSERT ... ON CONFLICT DO NOTHING` so a slug clash returns null without
 * aborting the surrounding transaction.
 */
const insertWithDerivedSlug = async (
  repos: Repositories,
  name: string,
): Promise<Workspace> => {
  for (const candidate of workspaceSlugCandidates(name, MAX_SLUG_ATTEMPTS)) {
    const created = await repos.workspaces.createIfSlugAvailable({
      name,
      slug: candidate,
    });
    if (created) return created;
  }
  throw new ApiError("CONFLICT", "Could not allocate workspace slug");
};
