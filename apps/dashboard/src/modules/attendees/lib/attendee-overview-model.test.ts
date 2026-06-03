import { describe, expect, it } from "vitest";
import type { AttendeeAssignedItem } from "@/modules/attendees/lib/attendee-detail-records";
import {
  buildAttendeeOverviewModel,
  groupAssignedItemSummary,
} from "@/modules/attendees/lib/attendee-overview-model";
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

describe("groupAssignedItemSummary", () => {
  it("groups visible summary statuses by item/date/status and reports hidden groups", () => {
    const result = groupAssignedItemSummary(
      [
        assignedItem("a1", "vip", "VIP", "date_1", "APPROVED"),
        assignedItem("a2", "vip", "VIP", "date_1", "APPROVED"),
        assignedItem("a3", "parking", "Parking", null, "PENDING"),
        assignedItem("a4", "meal", "Meal", null, "DECLINED"),
        assignedItem("a5", "ignored", "Ignored", null, "REVOKED"),
      ],
      2,
    );

    expect(result.visibleGroups).toHaveLength(2);
    expect(result.hiddenCount).toBe(1);
    expect(result.visibleGroups[0]).toMatchObject({
      key: "vip:date_1:APPROVED",
      quantity: 2,
    });
    expect(result.visibleGroups[1]).toMatchObject({
      key: "parking:all-dates:PENDING",
      quantity: 1,
    });
  });
});

const customField = (id: string): CustomFieldRecord => ({
  id,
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

const assignedItem = (
  id: string,
  itemId: string,
  itemName: string,
  dateId: string | null,
  status: AttendeeAssignedItem["status"],
): AttendeeAssignedItem => ({
  id,
  status,
  createdAt: "2026-05-20T10:00:00.000Z",
  eventDate: dateId
    ? {
        id: dateId,
        startsAt: "2026-05-20T10:00:00.000Z",
        endsAt: "2026-05-20T12:00:00.000Z",
        name: null,
        isShowDay: true,
      }
    : null,
  item: {
    id: itemId,
    name: itemName,
    description: null,
    category: "ACCESS",
    color: null,
    icon: null,
    status: "ACTIVE",
  },
});
