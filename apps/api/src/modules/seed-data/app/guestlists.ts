import type { Guestlist, Repositories } from "@runsheet/database";
import { toSlugBase } from "@/modules/events/event/slug";

export type SeedGuestlistFixture = {
  name: string;
  codePrefix: string;
  color: string;
  /** How many attendees `seedAppAttendees` should seed into this guestlist. */
  attendeeCount: number;
};

export type SeededGuestlist = {
  guestlist: Guestlist;
  fixture: SeedGuestlistFixture;
};

/** Guestlists for a seeded event, mirroring the spec 0029 sidebar mock. */
export const APP_SEED_GUESTLISTS: readonly SeedGuestlistFixture[] = [
  { name: "Crew", codePrefix: "CRW", color: "#5E6AD2", attendeeCount: 18 },
  { name: "Guests", codePrefix: "GST", color: "#26B5CE", attendeeCount: 32 },
  { name: "Artists", codePrefix: "ART", color: "#9B51E0", attendeeCount: 9 },
  { name: "Press", codePrefix: "PRS", color: "#EB5757", attendeeCount: 6 },
  { name: "Sponsors", codePrefix: "SPN", color: "#F2994A", attendeeCount: 11 },
  {
    name: "Volunteers",
    codePrefix: "VOL",
    color: "#27AE60",
    attendeeCount: 14,
  },
];

/** Seeds the event's guestlists (idempotent by event + name) and returns them. */
export const seedAppGuestlists = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    eventId: string;
    createdBy: string;
    fixtures?: readonly SeedGuestlistFixture[];
  },
): Promise<SeededGuestlist[]> => {
  const fixtures = args.fixtures ?? APP_SEED_GUESTLISTS;
  const seeded: SeededGuestlist[] = [];

  for (const [index, fixture] of fixtures.entries()) {
    const existing = await repos.guestlists.findByEventAndName({
      eventId: args.eventId,
      name: fixture.name,
    });
    const guestlist =
      existing ??
      (await repos.guestlists.create({
        workspaceId: args.workspaceId,
        eventId: args.eventId,
        name: fixture.name,
        slug: toSlugBase(fixture.name),
        codePrefix: fixture.codePrefix,
        color: fixture.color,
        sortOrder: index,
        createdByUserId: args.createdBy,
      }));
    seeded.push({ guestlist, fixture });
  }

  return seeded;
};
