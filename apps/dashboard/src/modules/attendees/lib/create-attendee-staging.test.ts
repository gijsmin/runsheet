import { describe, expect, it } from "vitest";
import {
  hasMeaningfulCreateInput,
  isFieldValueEmpty,
  noteToRemarkInput,
  type StagedRelation,
  splitCustomFields,
  stagedRelationToInput,
} from "@/modules/attendees/lib/create-attendee-staging";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

const field = (
  over: Partial<CustomFieldRecord> & Pick<CustomFieldRecord, "id" | "label">,
): CustomFieldRecord => ({
  key: over.id,
  type: "TEXT",
  required: false,
  sticky: false,
  portalEditable: false,
  sortOrder: 0,
  description: null,
  options: null,
  defaultValue: null,
  status: "ACTIVE",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...over,
});

const relation = (over: Partial<StagedRelation> = {}): StagedRelation => ({
  tempId: "t1",
  relatedAttendeeId: "att_1",
  name: "Marcus Brandt",
  displayId: "CRW-1",
  relationType: null,
  ...over,
});

const emptyArgs = {
  name: "",
  email: "",
  fieldValues: {},
  stagedItemCount: 0,
  relations: [] as StagedRelation[],
  note: "",
};

describe("splitCustomFields", () => {
  it("treats required or sticky fields as quick, the rest as optional", () => {
    const { quick, optional } = splitCustomFields([
      field({ id: "a", label: "A", required: true }),
      field({ id: "b", label: "B", sticky: true }),
      field({ id: "c", label: "C" }),
    ]);
    expect(quick.map((f) => f.id)).toEqual(["a", "b"]);
    expect(optional.map((f) => f.id)).toEqual(["c"]);
  });
});

describe("isFieldValueEmpty", () => {
  it("treats null/empty-string/false/empty-array as empty", () => {
    expect(isFieldValueEmpty(null)).toBe(true);
    expect(isFieldValueEmpty("")).toBe(true);
    expect(isFieldValueEmpty(false)).toBe(true);
    expect(isFieldValueEmpty([])).toBe(true);
    expect(isFieldValueEmpty("x")).toBe(false);
    expect(isFieldValueEmpty(true)).toBe(false);
  });
});

describe("hasMeaningfulCreateInput", () => {
  it("is false for a pristine draft", () => {
    expect(hasMeaningfulCreateInput(emptyArgs)).toBe(false);
  });

  it("is true once any field carries input", () => {
    expect(hasMeaningfulCreateInput({ ...emptyArgs, name: " Lina " })).toBe(
      true,
    );
    expect(hasMeaningfulCreateInput({ ...emptyArgs, note: "hi" })).toBe(true);
    expect(hasMeaningfulCreateInput({ ...emptyArgs, stagedItemCount: 1 })).toBe(
      true,
    );
    expect(
      hasMeaningfulCreateInput({ ...emptyArgs, relations: [relation()] }),
    ).toBe(true);
    expect(
      hasMeaningfulCreateInput({
        ...emptyArgs,
        fieldValues: { f1: "value" },
      }),
    ).toBe(true);
  });
});

describe("stagedRelationToInput", () => {
  it("omits relationType when unset, includes it otherwise", () => {
    expect(stagedRelationToInput(relation())).toEqual({
      relatedAttendeeId: "att_1",
    });
    expect(
      stagedRelationToInput(relation({ relationType: "plus_one" })),
    ).toEqual({ relatedAttendeeId: "att_1", relationType: "plus_one" });
  });
});

describe("noteToRemarkInput", () => {
  it("trims the body", () => {
    expect(noteToRemarkInput("  hello  ")).toEqual({ body: "hello" });
  });
});
