import type { Repositories, User } from "../../index";
import { APP_SEED_EXTRA_WORKSPACES } from "./constants";
import type { AppSeedRoles } from "./roles";

/**
 * Extra workspaces for the mobile workspace-selection design captures:
 * two joinable workspaces with bare events plus one whose membership is
 * removed ("Access removed" row). Only the capture user is a member, so
 * every other seed login keeps its single-workspace auto-select.
 * Safe to rerun.
 */
export const seedAppExtraWorkspaces = async (
  repos: Repositories,
  args: { captureUser: User; roles: AppSeedRoles },
): Promise<void> => {
  for (const blueprint of Object.values(APP_SEED_EXTRA_WORKSPACES)) {
    const workspace =
      (await repos.workspaces.findBySlug(blueprint.slug)) ??
      (await repos.workspaces.create({
        name: blueprint.name,
        slug: blueprint.slug,
      }));

    for (let index = 0; index < blueprint.eventCount; index += 1) {
      const name = `${blueprint.name} Show ${index + 1}`;
      const slug = `${blueprint.slug}-show-${index + 1}`;
      const existing = await repos.events.findNonDeletedByWorkspaceAndSlug({
        workspaceId: workspace.id,
        slug,
      });
      if (!existing) {
        await repos.events.create({
          workspaceId: workspace.id,
          name,
          slug,
          timezone: "Europe/Amsterdam",
          status: "active",
          createdBy: args.captureUser.id,
        });
      }
    }

    const memberships = await repos.workspaceMemberships.listForWorkspace({
      workspaceId: workspace.id,
      statuses: ["active", "removed"],
    });
    let membership = memberships.find(
      (row) => row.userId === args.captureUser.id,
    );
    membership ??= await repos.workspaceMemberships.create({
      workspaceId: workspace.id,
      userId: args.captureUser.id,
      roleId: args.roles.owner.id,
      status: "active",
      joinedAt: new Date(),
    });

    if (blueprint.removed && membership.status === "active") {
      await repos.workspaceMemberships.markRemoved({
        id: membership.id,
        removedAt: new Date(),
      });
    }
  }
};
