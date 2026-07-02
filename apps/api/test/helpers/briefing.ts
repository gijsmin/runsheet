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
  event: { name: "Launch Night" } as unknown as BriefingData["event"],
  customFieldValues: new Map(),
  customFields: [],
  assignedItems: [],
  eventDates: [],
});
