import { describe, expect, it } from "vitest";
import {
  draftSignature,
  draftToInput,
  type EventDateDraft,
  recordsToDrafts,
} from "@/modules/events/lib/event-date-draft";

const draft = (overrides: Partial<EventDateDraft> = {}): EventDateDraft => ({
  id: "row-1",
  name: "Show day",
  startsAt: new Date("2026-05-29T19:00:00.000Z"),
  endsAt: new Date("2026-05-30T03:00:00.000Z"),
  isShowDay: true,
  ...overrides,
});

describe("recordsToDrafts", () => {
  it("converts persisted records to drafts with client + server ids", () => {
    const drafts = recordsToDrafts([
      {
        id: "srv-1",
        startsAt: "2026-05-29T19:00:00.000Z",
        endsAt: "2026-05-30T03:00:00.000Z",
        name: "Main show",
        isShowDay: true,
      },
    ]);

    expect(drafts).toHaveLength(1);
    const [row] = drafts;
    expect(row?.id).toBe("srv-1");
    expect(row?.serverId).toBe("srv-1");
    expect(row?.name).toBe("Main show");
    expect(row?.isShowDay).toBe(true);
    expect(row?.startsAt?.toISOString()).toBe("2026-05-29T19:00:00.000Z");
    expect(row?.endsAt?.toISOString()).toBe("2026-05-30T03:00:00.000Z");
  });

  it("preserves a null name", () => {
    const [row] = recordsToDrafts([
      {
        id: "srv-2",
        startsAt: "2026-05-29T19:00:00.000Z",
        endsAt: "2026-05-30T03:00:00.000Z",
        name: null,
        isShowDay: false,
      },
    ]);
    expect(row?.name).toBeNull();
  });

  it("returns an empty array for no records", () => {
    expect(recordsToDrafts([])).toEqual([]);
  });
});

describe("draftToInput", () => {
  it("maps a persistable draft to a mutation input", () => {
    expect(draftToInput(draft())).toEqual({
      startsAt: "2026-05-29T19:00:00.000Z",
      endsAt: "2026-05-30T03:00:00.000Z",
      name: "Show day",
      isShowDay: true,
    });
  });

  it("returns null when the draft is not persistable", () => {
    expect(draftToInput(draft({ endsAt: null }))).toBeNull();
  });

  it("normalizes a blank or whitespace name to null", () => {
    expect(draftToInput(draft({ name: "   " }))?.name).toBeNull();
    expect(draftToInput(draft({ name: null }))?.name).toBeNull();
  });

  it("trims a populated name", () => {
    expect(draftToInput(draft({ name: "  Load-in  " }))?.name).toBe("Load-in");
  });
});

describe("draftSignature", () => {
  it("is stable for identical persistable content", () => {
    expect(draftSignature(draft())).toBe(draftSignature(draft()));
  });

  it("ignores client key and server id differences", () => {
    expect(draftSignature(draft({ id: "row-1" }))).toBe(
      draftSignature(draft({ id: "row-9", serverId: "srv-9" })),
    );
  });

  it("changes when a timestamp changes", () => {
    expect(draftSignature(draft())).not.toBe(
      draftSignature(draft({ endsAt: new Date("2026-05-30T04:00:00.000Z") })),
    );
  });

  it("changes when the show-day flag changes", () => {
    expect(draftSignature(draft({ isShowDay: true }))).not.toBe(
      draftSignature(draft({ isShowDay: false })),
    );
  });

  it("treats a blank name the same as null", () => {
    expect(draftSignature(draft({ name: "  " }))).toBe(
      draftSignature(draft({ name: null })),
    );
  });
});
