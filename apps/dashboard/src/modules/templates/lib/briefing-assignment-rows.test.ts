import { describe, expect, it } from "vitest";
import {
  type AssignmentInput,
  BRIEFING_OPTION_DISABLED,
  BRIEFING_OPTION_NOT_SET,
  type BriefingAssignmentRow,
  briefingRowSelectValue,
  buildBriefingAssignmentRows,
  decideBriefingAssignment,
  type GuestlistInput,
} from "./briefing-assignment-rows";

const guestlists: GuestlistInput[] = [
  { id: "gl-b", name: "Crew", sortOrder: 1 },
  { id: "gl-a", name: "Artists", sortOrder: 0 },
  { id: "gl-c", name: "Press", sortOrder: 2 },
];

describe("buildBriefingAssignmentRows", () => {
  it("orders rows by sortOrder then name and defaults to not-set", () => {
    const rows = buildBriefingAssignmentRows(guestlists, []);
    expect(rows.map((row) => row.guestlistId)).toEqual([
      "gl-a",
      "gl-b",
      "gl-c",
    ]);
    expect(rows.every((row) => row.state === "not-set")).toBe(true);
  });

  it("breaks sortOrder ties by name", () => {
    const tied: GuestlistInput[] = [
      { id: "z", name: "Zeta", sortOrder: 0 },
      { id: "a", name: "Alpha", sortOrder: 0 },
    ];
    const rows = buildBriefingAssignmentRows(tied, []);
    expect(rows.map((row) => row.guestlistId)).toEqual(["a", "z"]);
  });

  it("maps USE_TEMPLATE assignments to the template name", () => {
    const assignments: AssignmentInput[] = [
      {
        guestlistId: "gl-a",
        mode: "USE_TEMPLATE",
        templateId: "tpl-1",
        templateName: "Artist briefing",
      },
    ];
    const rows = buildBriefingAssignmentRows(guestlists, assignments);
    const artists = rows.find((row) => row.guestlistId === "gl-a");
    expect(artists).toMatchObject({
      state: "use-template",
      templateId: "tpl-1",
      templateName: "Artist briefing",
    });
  });

  it("maps DISABLED assignments to the disabled state", () => {
    const assignments: AssignmentInput[] = [
      {
        guestlistId: "gl-b",
        mode: "DISABLED",
        templateId: null,
        templateName: null,
      },
    ];
    const rows = buildBriefingAssignmentRows(guestlists, assignments);
    const crew = rows.find((row) => row.guestlistId === "gl-b");
    expect(crew?.state).toBe("disabled");
    expect(crew?.templateId).toBeNull();
  });

  it("ignores assignments without a matching guestlist (event-level slots)", () => {
    const assignments: AssignmentInput[] = [
      {
        guestlistId: "not-a-guestlist",
        mode: "USE_TEMPLATE",
        templateId: "tpl-9",
        templateName: "Orphan",
      },
    ];
    const rows = buildBriefingAssignmentRows(guestlists, assignments);
    expect(rows).toHaveLength(3);
    expect(rows.every((row) => row.state === "not-set")).toBe(true);
  });
});

const rowFor = (
  overrides: Partial<BriefingAssignmentRow>,
): BriefingAssignmentRow => ({
  guestlistId: "gl-a",
  guestlistName: "Artists",
  state: "not-set",
  templateId: null,
  templateName: null,
  ...overrides,
});

describe("briefingRowSelectValue", () => {
  it("returns the template id for a use-template row", () => {
    expect(
      briefingRowSelectValue(
        rowFor({ state: "use-template", templateId: "tpl-1" }),
      ),
    ).toBe("tpl-1");
  });

  it("returns the disabled sentinel for a disabled row", () => {
    expect(briefingRowSelectValue(rowFor({ state: "disabled" }))).toBe(
      BRIEFING_OPTION_DISABLED,
    );
  });

  it("returns the not-set sentinel for a not-set row", () => {
    expect(briefingRowSelectValue(rowFor({ state: "not-set" }))).toBe(
      BRIEFING_OPTION_NOT_SET,
    );
  });
});

describe("decideBriefingAssignment", () => {
  it("returns noop when the selection matches the current state", () => {
    const row = rowFor({ state: "use-template", templateId: "tpl-1" });
    expect(decideBriefingAssignment(row, "tpl-1")).toEqual({ kind: "noop" });
  });

  it("returns set with a templateId when a template is chosen", () => {
    const row = rowFor({ state: "not-set" });
    expect(decideBriefingAssignment(row, "tpl-2")).toEqual({
      kind: "set",
      templateId: "tpl-2",
    });
  });

  it("returns set with null templateId when disabled is chosen", () => {
    const row = rowFor({ state: "not-set" });
    expect(decideBriefingAssignment(row, BRIEFING_OPTION_DISABLED)).toEqual({
      kind: "set",
      templateId: null,
    });
  });

  it("returns clear when not-set is chosen from a set row", () => {
    const row = rowFor({ state: "use-template", templateId: "tpl-1" });
    expect(decideBriefingAssignment(row, BRIEFING_OPTION_NOT_SET)).toEqual({
      kind: "clear",
    });
  });

  it("switches a disabled row to a template", () => {
    const row = rowFor({ state: "disabled" });
    expect(decideBriefingAssignment(row, "tpl-3")).toEqual({
      kind: "set",
      templateId: "tpl-3",
    });
  });
});
