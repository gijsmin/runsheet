import type { Repositories } from "@runsheet/database";
import { seedAppAssignedItems } from "./app/assigned-items";
import { seedAppAttendeeDates } from "./app/attendee-dates";
import { seedAppAttendees } from "./app/attendees";
import { seedAppBilling } from "./app/billing";
import { seedAppCustomFields } from "./app/custom-fields";
import { seedAppEventMemberships } from "./app/event-memberships";
import { seedAppEvents } from "./app/events";
import { seedAppGuestlists } from "./app/guestlists";
import { seedAppInvitations } from "./app/invitations";
import { seedAppItems } from "./app/items";
import { seedAppPartners } from "./app/partners";
import { resolveAppSeedRoles } from "./app/roles";
import { seedAppUsers } from "./app/users";
import { seedAppWorkspace } from "./app/workspace";

export type AppSeedSummary = {
  pendingInvitation: {
    email: string;
    rawToken: string;
  };
};

/** Seeds the default application dataset. Safe to rerun. Returns a summary the CLI prints for the developer. */
export const seedAppData = async (
  repos: Repositories,
): Promise<AppSeedSummary> => {
  const roles = await resolveAppSeedRoles(repos);
  const users = await seedAppUsers(repos);
  const workspace = await seedAppWorkspace(repos, {
    users,
    roles,
  });
  await seedAppBilling(repos, {
    workspaceId: workspace.workspace.id,
  });
  // Workspace-level demo partners + contacts (reused across all events).
  await seedAppPartners(repos, {
    workspaceId: workspace.workspace.id,
    createdBy: users.admin.id,
  });
  const events = await seedAppEvents(repos, {
    workspaceId: workspace.workspace.id,
    createdBy: users.admin.id,
  });
  // Items, guestlists, attendees, and assigned items for the events the attendee
  // surface works against (spec 0029). The draft event stays empty.
  for (const eventId of [events.active.id, events.singleDay.id]) {
    await seedAppItems(repos, {
      workspaceId: workspace.workspace.id,
      eventId,
      createdBy: users.admin.id,
    });
    const guestlists = await seedAppGuestlists(repos, {
      workspaceId: workspace.workspace.id,
      eventId,
      createdBy: users.admin.id,
    });
    // Every guestlist gets a representative custom-field set so the Overview
    // "Details" grid is never empty.
    await seedAppCustomFields(repos, {
      workspaceId: workspace.workspace.id,
      eventId,
      createdBy: users.admin.id,
      guestlists,
    });
    await seedAppAttendees(repos, {
      workspaceId: workspace.workspace.id,
      eventId,
      guestlists,
      createdBy: users.admin.id,
    });
    await seedAppAttendeeDates(repos, {
      workspaceId: workspace.workspace.id,
      eventId,
    });
    await seedAppAssignedItems(repos, {
      workspaceId: workspace.workspace.id,
      eventId,
      createdBy: users.admin.id,
    });
  }

  await seedAppEventMemberships(repos, {
    workspaceId: workspace.workspace.id,
    activeEventId: events.active.id,
    managerMembershipId: workspace.memberships.manager.id,
    viewerMembershipId: workspace.memberships.viewer.id,
    eventManagerRoleId: roles.eventManager.id,
    eventViewerRoleId: roles.eventViewer.id,
    createdBy: users.admin.id,
  });

  const invitations = await seedAppInvitations(repos, {
    workspaceId: workspace.workspace.id,
    users,
    roles,
  });

  return {
    pendingInvitation: {
      email: invitations.pending.email,
      rawToken: invitations.pendingRawToken,
    },
  };
};
