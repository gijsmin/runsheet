import { describe, expect, it } from "vitest";
import { buildAttendeeOverviewModel } from "@/modules/attendees/lib/attendee-overview-model";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

describe("buildAttendeeOverviewModel", () => {
  it("slices custom fields until show-all is enabled", () => {
    const fields = Array.from({ length: 8 }, (_value, index) =>
      customField(`field_${index}`),
    );

    expect(
      buildAttendeeOverviewModel({
        activeFields: fields,
        customFieldValues: [],
        showAllFields: false,
        canUpdate: true,
        canManageRelated: true,
        isArchived: false,
      }),
    ).toMatchObject({
      canEdit: true,
      canManageRelated: true,
      hasOverflowFields: true,
      visibleFields: fields.slice(0, 6),
    });

    expect(
      buildAttendeeOverviewModel({
        activeFields: fields,
        customFieldValues: [],
        showAllFields: true,
        canUpdate: true,
        canManageRelated: true,
        isArchived: false,
      }).visibleFields,
    ).toEqual(fields);
  });

  it("builds stored custom-field values and disables edits when archived", () => {
    const model = buildAttendeeOverviewModel({
      activeFields: [customField("company")],
      customFieldValues: [
        { customField: { id: "company" }, value: "Runsheet" },
        { customField: { id: "role" }, value: "Producer" },
      ],
      showAllFields: false,
      canUpdate: true,
      canManageRelated: true,
      isArchived: true,
    });

    expect(model.canEdit).toBe(false);
    expect(model.canManageRelated).toBe(false);
    expect(model.storedById.get("company")).toBe("Runsheet");
    expect(model.storedById.get("role")).toBe("Producer");
  });
});

const customField = (id: string): CustomFieldRecord => ({
  id,
  key: id,
  label: id,
  type: "TEXT",
  required: false,
  sticky: false,
  sortOrder: 0,
  description: null,
  options: null,
  defaultValue: null,
  status: "ACTIVE",
  createdAt: "2026-05-20T10:00:00.000Z",
  updatedAt: "2026-05-20T10:00:00.000Z",
});
