import { describe, expect, it } from "vitest";
import {
  hasMeaningfulCreateInput,
  isFieldValueEmpty,
  noteToRemarkInput,
  specToStagedItem,
  splitCustomFields,
  stagedItemToAssignInput,
  stagedRelationToInput,
} from "@/modules/attendees/components/attendee-create-pane/staged";
import type { StagedAssignedItem } from "@/modules/attendees/components/attendee-create-pane/types";
import type { AssignSpec } from "@/modules/attendees/lib/assigned-items-orchestration";
import type { AssignableItemOption } from "@/modules/attendees/lib/assigned-items-types";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

const field = (
  overrides: Partial<CustomFieldRecord> & Pick<CustomFieldRecord, "id">,
): CustomFieldRecord => ({
  label: "Field",
  type: "TEXT",
  required: false,
  sticky: false,
  sortOrder: 0,
  description: null,
  options: null,
  defaultValue: null,
  status: "ACTIVE",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...overrides,
});

const EMPTY_STAGED = {
  name: "",
  email: "",
  fieldValues: {},
  items: [],
  relations: [],
  note: "",
} as const;

describe("splitCustomFields", () => {
  it("treats required or sticky fields as quick, the rest as optional", () => {
    const fields = [
      field({ id: "req", required: true }),
      field({ id: "sticky", sticky: true }),
      field({ id: "opt" }),
    ];
    const { quick, optional } = splitCustomFields(fields);
    expect(quick.map((f) => f.id)).toEqual(["req", "sticky"]);
    expect(optional.map((f) => f.id)).toEqual(["opt"]);
  });

  it("preserves input order within each bucket", () => {
    const fields = [
      field({ id: "a" }),
      field({ id: "b", required: true }),
      field({ id: "c" }),
    ];
    const { quick, optional } = splitCustomFields(fields);
    expect(quick.map((f) => f.id)).toEqual(["b"]);
    expect(optional.map((f) => f.id)).toEqual(["a", "c"]);
  });
});

describe("isFieldValueEmpty", () => {
  it("treats null, empty string, false, and empty array as empty", () => {
    expect(isFieldValueEmpty(null)).toBe(true);
    expect(isFieldValueEmpty("")).toBe(true);
    expect(isFieldValueEmpty(false)).toBe(true);
    expect(isFieldValueEmpty([])).toBe(true);
  });

  it("treats text, numbers, true, and non-empty arrays as filled", () => {
    expect(isFieldValueEmpty("x")).toBe(false);
    expect(isFieldValueEmpty(0)).toBe(false);
    expect(isFieldValueEmpty(true)).toBe(false);
    expect(isFieldValueEmpty(["a"])).toBe(false);
  });
});

describe("hasMeaningfulCreateInput", () => {
  it("is false for an untouched draft", () => {
    expect(hasMeaningfulCreateInput(EMPTY_STAGED)).toBe(false);
  });

  it("is true when name, email, or note has content", () => {
    expect(hasMeaningfulCreateInput({ ...EMPTY_STAGED, name: " Lina " })).toBe(
      true,
    );
    expect(hasMeaningfulCreateInput({ ...EMPTY_STAGED, email: "a@b.co" })).toBe(
      true,
    );
    expect(hasMeaningfulCreateInput({ ...EMPTY_STAGED, note: "hi" })).toBe(
      true,
    );
  });

  it("is true when a custom field is filled or rows are staged", () => {
    expect(
      hasMeaningfulCreateInput({ ...EMPTY_STAGED, fieldValues: { f: "v" } }),
    ).toBe(true);
    expect(
      hasMeaningfulCreateInput({
        ...EMPTY_STAGED,
        items: [stagedItem()],
      }),
    ).toBe(true);
    expect(
      hasMeaningfulCreateInput({
        ...EMPTY_STAGED,
        relations: [
          {
            tempId: "t",
            relatedAttendeeId: "a",
            name: "n",
            displayId: "X-1",
            relationType: null,
          },
        ],
      }),
    ).toBe(true);
  });

  it("ignores empty custom-field values", () => {
    expect(
      hasMeaningfulCreateInput({
        ...EMPTY_STAGED,
        fieldValues: { a: null, b: "", c: false, d: [] },
      }),
    ).toBe(false);
  });
});

const stagedItem = (
  overrides: Partial<StagedAssignedItem> = {},
): StagedAssignedItem => ({
  tempId: "t1",
  itemId: "item_1",
  name: "VIP credential",
  category: "Credential",
  icon: "star",
  color: "#4F5BC4",
  eventDateId: null,
  eventDateLabel: null,
  quantity: 1,
  ...overrides,
});

describe("stagedItemToAssignInput", () => {
  it("omits eventDateId for whole-event items and stays review-first", () => {
    expect(stagedItemToAssignInput(stagedItem())).toEqual({
      itemId: "item_1",
      quantity: 1,
      approvalIntent: "PENDING_REVIEW",
    });
  });

  it("includes eventDateId when date-scoped", () => {
    expect(
      stagedItemToAssignInput(
        stagedItem({ eventDateId: "date_1", quantity: 2 }),
      ),
    ).toEqual({
      itemId: "item_1",
      eventDateId: "date_1",
      quantity: 2,
      approvalIntent: "PENDING_REVIEW",
    });
  });
});

describe("stagedRelationToInput", () => {
  it("omits relationType when none is chosen", () => {
    expect(
      stagedRelationToInput({
        tempId: "t",
        relatedAttendeeId: "a",
        name: "n",
        displayId: "X-1",
        relationType: null,
      }),
    ).toEqual({ relatedAttendeeId: "a" });
  });

  it("includes the relation key when set", () => {
    expect(
      stagedRelationToInput({
        tempId: "t",
        relatedAttendeeId: "a",
        name: "n",
        displayId: "X-1",
        relationType: "plus_one",
      }),
    ).toEqual({ relatedAttendeeId: "a", relationType: "plus_one" });
  });
});

describe("noteToRemarkInput", () => {
  it("trims the body", () => {
    expect(noteToRemarkInput("  hello  ")).toEqual({ body: "hello" });
  });
});

describe("specToStagedItem", () => {
  const item: AssignableItemOption = {
    id: "item_1",
    name: "VIP credential",
    category: "Credential",
    icon: "star",
    color: "#4F5BC4",
    supportsDates: true,
    dates: [{ id: "date_1", label: "Sat Jun 20" }],
  };

  it("resolves the date label for a date-scoped spec", () => {
    const spec: AssignSpec = {
      itemId: "item_1",
      eventDateId: "date_1",
      quantity: 2,
      status: "PENDING",
    };
    expect(specToStagedItem(spec, item, "t9")).toEqual({
      tempId: "t9",
      itemId: "item_1",
      name: "VIP credential",
      category: "Credential",
      icon: "star",
      color: "#4F5BC4",
      eventDateId: "date_1",
      eventDateLabel: "Sat Jun 20",
      quantity: 2,
    });
  });

  it("leaves the date label null for a whole-event spec", () => {
    const spec: AssignSpec = {
      itemId: "item_1",
      eventDateId: null,
      quantity: 1,
      status: "PENDING",
    };
    expect(specToStagedItem(spec, item, "t10").eventDateLabel).toBeNull();
  });
});
