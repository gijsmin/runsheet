import type { MutationResolvers } from "@generated/resolvers";
import type { Repositories, Workspace } from "@runsheet/database";
import { createWorkspaceInputSchema } from "@runsheet/validation";
import { isUniqueViolation, mapPostgresError } from "@/core/db/errors";
import { ApiError, throwApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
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

  const workspace = await ctx.db.transaction(async ({ repos }) => {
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

    return created;
  });

  return toGraphQLWorkspace(workspace);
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
    if (isUniqueViolation(err)) {
      throwApiError("SLUG_TAKEN", "Workspace slug is already in use", {
        path: ["slug"],
      });
    }
    throw mapPostgresError(err) ?? err;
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
