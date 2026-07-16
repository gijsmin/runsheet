import { faker } from "@faker-js/faker";
import { toWorkspaceSlugBase } from "@runsheet/validation";
import type { Repositories, Tx } from "../index";
import { seedAppBilling } from "./app/billing";
import { seedAppEventMemberships } from "./app/event-memberships";
import { seedAppExtraWorkspaces } from "./app/extra-workspaces";
import { seedAppInvitations } from "./app/invitations";
import { seedAppPartners } from "./app/partners";
import { resolveAppSeedRoles } from "./app/roles";
import { seedAppTemplates, seedBriefingAssignments } from "./app/templates";
import { seedAppUsers } from "./app/users";
import { seedAppWorkspace } from "./app/workspace";
import { buildEventBlueprints } from "./fixtures/events";
import { activity } from "./lib/activity";
import { createSeedClock } from "./lib/clock";
import type { SeedContext } from "./lib/context";
import { seedEvent } from "./lib/seed-event";

const DAY_MS = 24 * 60 * 60 * 1000;
const FAKER_SEED = 20260619;

export type AppSeedSummary = {
  pendingInvitation: {
    email: string;
    rawToken: string;
  };
};

/** Seeds the default application dataset. Safe to rerun. Returns a summary the CLI prints for the developer. */
export const seedAppData = async (
  db: Tx,
  repos: Repositories,
  options: { tokenSecret: string },
): Promise<AppSeedSummary> => {
  const now = new Date();

  const roles = await resolveAppSeedRoles(repos);
  const users = await seedAppUsers(repos);
  const workspace = await seedAppWorkspace(repos, { users, roles });
  const workspaceId = workspace.workspace.id;

  // Pro plan so the workspace supports the seeded attendee volume.
  const billing = await seedAppBilling(repos, { workspaceId });

  // Workspace-level demo partners + contacts (reused across all events).
  await seedAppPartners(repos, { workspaceId, createdBy: users.admin.id });

  // Mobile workspace-selection fixtures: extra workspaces on the capture user.
  await seedAppExtraWorkspaces(repos, { captureUser: users.capture, roles });

  faker.seed(FAKER_SEED);
  const ctx: SeedContext = {
    db,
    repos,
    clock: createSeedClock(now),
    faker,
    workspaceId,
    actor: {
      userId: users.admin.id,
      label:
        [users.admin.firstName, users.admin.lastName]
          .filter(Boolean)
          .join(" ") || "Admin User",
    },
  };

  if (billing.upgraded) {
    const planAt = new Date(now.getTime() - 37 * DAY_MS);
    await activity.planChanged(ctx, {
      fromPlanKey: "free",
      toPlanKey: "pro",
      fromInterval: null,
      toInterval: "monthly",
      effectiveAt: planAt,
      at: planAt,
    });
  }

  // Build every event end-to-end (dates, guestlists, custom fields + values,
  // items, attendees, assignments, backdated activity) from its blueprint.
  for (const blueprint of buildEventBlueprints(now)) {
    await seedEvent(ctx, blueprint);
  }

  // Restricted mobile capture profile: the viewer user gets check-in staff on
  // the mobile demo event (attendee.view + item.view + checkin.*, no
  // item.assign, no remarks) for the no-permission design captures.
  const northside = await repos.events.findNonDeletedByWorkspaceAndSlug({
    workspaceId,
    slug: toWorkspaceSlugBase("Northside Summer Festival"),
  });
  if (northside) {
    const hasCheckinStaff =
      await repos.eventMemberships.existsByMembershipEventRole({
        workspaceMembershipId: workspace.memberships.viewer.id,
        eventId: northside.id,
        roleId: roles.eventCheckinStaff.id,
      });
    if (!hasCheckinStaff) {
      await repos.eventMemberships.create({
        workspaceId,
        eventId: northside.id,
        workspaceMembershipId: workspace.memberships.viewer.id,
        roleId: roles.eventCheckinStaff.id,
        createdBy: users.admin.id,
      });
    }
  }

  // Grant the manager + viewer event roles on the multi-date festival.
  const festival = await repos.events.findNonDeletedByWorkspaceAndSlug({
    workspaceId,
    slug: toWorkspaceSlugBase("Upclose 2026"),
  });
  if (festival) {
    await seedAppEventMemberships(repos, {
      workspaceId,
      activeEventId: festival.id,
      managerMembershipId: workspace.memberships.manager.id,
      viewerMembershipId: workspace.memberships.viewer.id,
      eventManagerRoleId: roles.eventManager.id,
      eventViewerRoleId: roles.eventViewer.id,
      createdBy: users.admin.id,
    });

    // Realistic templates (briefing/order pages + attendee/order emails) on the
    // showcase event so the editor is reviewable without authoring from scratch.
    await seedAppTemplates(repos, {
      workspaceId,
      eventId: festival.id,
      createdBy: users.admin.id,
    });

    // Assign the briefing template to the festival's guestlists via
    // template_assignments so seeded attendees' briefings resolve.
    await seedBriefingAssignments(repos, {
      workspaceId,
      eventId: festival.id,
      createdBy: users.admin.id,
    });
  }

  const invitations = await seedAppInvitations(repos, {
    workspaceId,
    users,
    roles,
    tokenSecret: options.tokenSecret,
  });

  const invitedAt = new Date(now.getTime() - 36 * DAY_MS);
  for (const invitation of [
    invitations.pending,
    invitations.revoked,
    invitations.expired,
  ]) {
    await activity.memberInvited(ctx, {
      invitationId: invitation.id,
      email: invitation.email,
      roleId: invitation.roleId,
      expiresAt: invitation.expiresAt,
      at: invitedAt,
    });
  }

  return {
    pendingInvitation: {
      email: invitations.pending.email,
      rawToken: invitations.pendingRawToken,
    },
  };
};
