import { describe, expect, it } from "vitest";
import { filterRelatedCandidates } from "./related-attendee-picker";

const CANDIDATES = [
  { id: "att_self", name: "Lina Brandt", displayId: "CRW-1" },
  { id: "att_2", name: "Mara Vogel", displayId: "CRW-2" },
  { id: "att_3", name: "Tom Becker", displayId: "VIP-9" },
  { id: "att_4", name: "Nora Fischer", displayId: "PRESS-4" },
];

describe("filterRelatedCandidates", () => {
  it("excludes self and already-related attendees", () => {
    const result = filterRelatedCandidates({
      candidates: CANDIDATES,
      selfId: "att_self",
      relatedIds: new Set(["att_2"]),
      search: "",
    });
    expect(result.map((c) => c.id)).toEqual(["att_3", "att_4"]);
  });

  it("matches name or display id case-insensitively", () => {
    expect(
      filterRelatedCandidates({
        candidates: CANDIDATES,
        selfId: "att_self",
        relatedIds: new Set(),
        search: "vip",
      }).map((c) => c.id),
    ).toEqual(["att_3"]);

    expect(
      filterRelatedCandidates({
        candidates: CANDIDATES,
        selfId: "att_self",
        relatedIds: new Set(),
        search: "fisch",
      }).map((c) => c.id),
    ).toEqual(["att_4"]);
  });
});
