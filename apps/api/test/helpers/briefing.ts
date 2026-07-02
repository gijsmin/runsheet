import type { BriefingData } from "@/modules/briefing/render/briefing-data";

/** Minimal bounded briefing data bag shared by the render unit tests. */
export const briefingData = (): BriefingData => ({
  attendee: {
    name: "Ada Lovelace",
    email: "ada@example.com",
    status: "approved",
    source: "internal",
  } as unknown as BriefingData["attendee"],
  guestlist: {
    id: "gl-1",
    name: "Crew",
  } as unknown as BriefingData["guestlist"],
  event: {
    name: "Launch Night",
    location: "Warehouse 8",
    timezone: "Europe/Amsterdam",
  } as unknown as BriefingData["event"],
  customFieldValues: new Map(),
  customFields: [],
  assignedItems: [],
  eventDates: [
    {
      id: "date-1",
      startsAt: new Date("2026-06-12T16:00:00.000Z"),
      endsAt: new Date("2026-06-12T21:30:00.000Z"),
      isShowDay: true,
    },
  ],
});
