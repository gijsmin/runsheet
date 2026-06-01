import { describe, expect, it } from "vitest";
import {
  EVENT_DATE_CHIP_KINDS,
  EVENT_DATE_CHIP_LABEL_KEYS,
  type EventDateChipKind,
  getChipRowDefaults,
} from "@/modules/events/lib/event-date-chip";

describe("EVENT_DATE_CHIP_KINDS", () => {
  it("lists the five quick-add kinds in tray order", () => {
    expect(EVENT_DATE_CHIP_KINDS).toEqual([
      "show-day",
      "load-in",
      "load-out",
      "rehearsal",
      "other",
    ]);
  });
});

describe("getChipRowDefaults", () => {
  it("maps show-day to the show-day label and is_show_day true", () => {
    expect(getChipRowDefaults("show-day")).toEqual({
      nameKey: "events.dates.quickAdd.showDay",
      isShowDay: true,
    });
  });

  it("maps load-in / load-out / rehearsal to their labels without show-day", () => {
    expect(getChipRowDefaults("load-in")).toEqual({
      nameKey: "events.dates.quickAdd.loadIn",
      isShowDay: false,
    });
    expect(getChipRowDefaults("load-out")).toEqual({
      nameKey: "events.dates.quickAdd.loadOut",
      isShowDay: false,
    });
    expect(getChipRowDefaults("rehearsal")).toEqual({
      nameKey: "events.dates.quickAdd.rehearsal",
      isShowDay: false,
    });
  });

  it("maps other to a null name (placeholder shows) without show-day", () => {
    expect(getChipRowDefaults("other")).toEqual({
      nameKey: null,
      isShowDay: false,
    });
  });

  it("only show-day sets is_show_day", () => {
    const showDayKinds = EVENT_DATE_CHIP_KINDS.filter(
      (kind) => getChipRowDefaults(kind).isShowDay,
    );
    expect(showDayKinds).toEqual(["show-day"]);
  });

  it("falls back to other semantics for an unknown kind", () => {
    expect(getChipRowDefaults("travel" as EventDateChipKind)).toEqual({
      nameKey: null,
      isShowDay: false,
    });
  });
});

describe("EVENT_DATE_CHIP_LABEL_KEYS", () => {
  it("provides a button label key for every chip kind", () => {
    for (const kind of EVENT_DATE_CHIP_KINDS) {
      expect(EVENT_DATE_CHIP_LABEL_KEYS[kind]).toMatch(
        /^events\.dates\.quickAdd\./,
      );
    }
  });

  it("labels the other chip even though its row name is null", () => {
    expect(EVENT_DATE_CHIP_LABEL_KEYS.other).toBe(
      "events.dates.quickAdd.other",
    );
    expect(getChipRowDefaults("other").nameKey).toBeNull();
  });
});
