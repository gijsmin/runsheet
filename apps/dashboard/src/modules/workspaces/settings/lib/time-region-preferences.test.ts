import { describe, expect, it } from "vitest";
import {
  buildTimeRegionUpdatePayload,
  getStartOfWeekLabelKey,
  getTimeRegionAutosaveDecision,
  getWorkspaceLocaleOptions,
  getWorkspaceStartOfWeekOptions,
  mapTimeRegionError,
  resolveTimeRegionFallback,
  resolveTimezonePreview,
} from "./time-region-preferences";

describe("time region preference helpers", () => {
  it("uses the curated workspace locale values for dashboard options", () => {
    expect(getWorkspaceLocaleOptions()).toEqual([
      {
        labelKey: "workspaceSettings.timeRegion.defaultLocale.options.enUS",
        value: "en-US",
      },
      {
        labelKey: "workspaceSettings.timeRegion.defaultLocale.options.enGB",
        value: "en-GB",
      },
      {
        labelKey: "workspaceSettings.timeRegion.defaultLocale.options.nlNL",
        value: "nl-NL",
      },
    ]);
  });

  it("exposes only Sunday and Monday as start-of-week options", () => {
    expect(getWorkspaceStartOfWeekOptions()).toEqual([
      {
        labelKey: "workspaceSettings.timeRegion.startOfWeek.options.sunday",
        value: "SUNDAY",
      },
      {
        labelKey: "workspaceSettings.timeRegion.startOfWeek.options.monday",
        value: "MONDAY",
      },
    ]);
  });

  it("resolves start-of-week display labels including the fallback value", () => {
    expect(getStartOfWeekLabelKey(null)).toBe(
      "workspaceSettings.timeRegion.startOfWeek.fallback",
    );
    expect(getStartOfWeekLabelKey("MONDAY")).toBe(
      "workspaceSettings.timeRegion.startOfWeek.options.monday",
    );
    expect(getStartOfWeekLabelKey("SOMEDAY")).toBe(
      "workspaceSettings.timeRegion.startOfWeek.label",
    );
  });

  it("builds explicit single-field update payloads for every preference", () => {
    expect(
      buildTimeRegionUpdatePayload({
        field: "defaultTimezone",
        value: "Europe/Amsterdam",
      }),
    ).toEqual({ defaultTimezone: "Europe/Amsterdam" });

    expect(
      buildTimeRegionUpdatePayload({
        field: "defaultLocale",
        value: "nl-NL",
      }),
    ).toEqual({ defaultLocale: "nl-NL" });

    expect(
      buildTimeRegionUpdatePayload({
        field: "startOfWeek",
        value: "MONDAY",
      }),
    ).toEqual({ startOfWeek: "MONDAY" });
  });

  it("builds explicit null clears for every preference", () => {
    expect(
      buildTimeRegionUpdatePayload({
        field: "defaultTimezone",
        value: null,
      }),
    ).toEqual({ defaultTimezone: null });

    expect(
      buildTimeRegionUpdatePayload({
        field: "defaultLocale",
        value: null,
      }),
    ).toEqual({ defaultLocale: null });

    expect(
      buildTimeRegionUpdatePayload({
        field: "startOfWeek",
        value: null,
      }),
    ).toEqual({ startOfWeek: null });
  });

  it("decides autosave no-ops and saves with normalized values", () => {
    expect(
      getTimeRegionAutosaveDecision({
        draftValue: " Europe/Amsterdam ",
        field: "defaultTimezone",
        savedValue: "Europe/Amsterdam",
      }),
    ).toEqual({
      field: "defaultTimezone",
      kind: "noop",
      value: "Europe/Amsterdam",
    });

    expect(
      getTimeRegionAutosaveDecision({
        draftValue: "",
        field: "defaultLocale",
        savedValue: "nl-NL",
      }),
    ).toEqual({
      field: "defaultLocale",
      input: { defaultLocale: null },
      kind: "save",
      value: null,
    });
  });

  it("resolves exact fallback copy keys for null preferences", () => {
    expect(resolveTimeRegionFallback("defaultTimezone", null)).toEqual({
      messageKey: "workspaceSettings.timeRegion.defaultTimezone.fallback",
    });
    expect(resolveTimeRegionFallback("defaultLocale", "en-US")).toBeNull();
    expect(resolveTimeRegionFallback("startOfWeek", null)).toEqual({
      messageKey: "workspaceSettings.timeRegion.startOfWeek.fallback",
    });
  });

  it("maps server errors to field-level time-region copy", () => {
    expect(
      mapTimeRegionError({
        code: "INVALID_TIMEZONE",
        path: ["defaultTimezone"],
      }),
    ).toEqual({
      field: "defaultTimezone",
      messageKey: "workspaceSettings.timeRegion.errors.invalidTimezone",
      target: "field",
    });

    expect(
      mapTimeRegionError({
        code: "INVALID_INPUT",
        path: ["defaultLocale"],
      }),
    ).toEqual({
      field: "defaultLocale",
      messageKey: "workspaceSettings.timeRegion.errors.invalidLocale",
      target: "field",
    });

    expect(
      mapTimeRegionError({
        code: "INVALID_INPUT",
        path: ["startOfWeek"],
      }),
    ).toEqual({
      field: "startOfWeek",
      messageKey: "workspaceSettings.timeRegion.errors.invalidStartOfWeek",
      target: "field",
    });
  });

  it("maps unknown server errors to root workspace settings copy", () => {
    expect(
      mapTimeRegionError({
        code: "UNKNOWN",
      }),
    ).toEqual({
      messageKey: "workspaceSettings.errors.unknown",
      target: "root",
    });
  });

  it("builds dashboard-local timezone previews without persisting derived copy", () => {
    const preview = resolveTimezonePreview({
      browserTimezone: "UTC",
      locale: "en-US",
      now: new Date("2026-05-19T10:00:00.000Z"),
      timezone: null,
    });

    expect(preview?.source).toBe("browser");
    expect(preview?.timezone).toBe("UTC");
    expect(preview?.text).toContain("UTC");
  });

  it("prefers workspace timezone values for dashboard-local previews", () => {
    const preview = resolveTimezonePreview({
      browserTimezone: "UTC",
      locale: "en-US",
      now: new Date("2026-05-19T10:00:00.000Z"),
      timezone: "Europe/Amsterdam",
    });

    expect(preview?.source).toBe("workspace");
    expect(preview?.timezone).toBe("Europe/Amsterdam");
    expect(preview?.text).toBeTruthy();
  });
});
