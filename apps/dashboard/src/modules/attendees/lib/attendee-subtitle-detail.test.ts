import { describe, expect, it } from "vitest";
import type { AttendeeDetailRecord } from "@/modules/attendees/api/use-attendee-detail";
import { getAttendeeSubtitleDetail } from "@/modules/attendees/lib/attendee-subtitle-detail";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

const labels = { checkboxYes: "Yes", multiSelectSeparator: ", " };

const field = (overrides: Partial<CustomFieldRecord>): CustomFieldRecord =>
  ({
    id: overrides.id ?? "field_1",
    label: overrides.label ?? "Company",
    type: overrides.type ?? "TEXT",
    required: false,
    sticky: false,
    sortOrder: 0,
    description: null,
    options: overrides.options ?? null,
    defaultValue: null,
    status: "ACTIVE",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  }) as CustomFieldRecord;

const value = (
  customField: CustomFieldRecord,
  storedValue: unknown,
): AttendeeDetailRecord["customFieldValues"][number] =>
  ({
    customField,
    value: storedValue,
  }) as AttendeeDetailRecord["customFieldValues"][number];

describe("getAttendeeSubtitleDetail", () => {
  it("uses the first non-empty role/title/company custom-field display", () => {
    expect(
      getAttendeeSubtitleDetail(
        [
          value(field({ id: "notes", label: "Notes" }), "Backstage"),
          value(field({ id: "role", label: "Role" }), "Speaker"),
          value(field({ id: "company", label: "Company" }), "Runsheet"),
        ],
        labels,
      ),
    ).toBe("Speaker");
  });

  it("formats select values with option labels", () => {
    expect(
      getAttendeeSubtitleDetail(
        [
          value(
            field({
              id: "company",
              label: "Company",
              type: "SELECT",
              options: [
                { value: "rs", label: "Runsheet", sortOrder: 0 },
              ] as CustomFieldRecord["options"],
            }),
            "rs",
          ),
        ],
        labels,
      ),
    ).toBe("Runsheet");
  });

  it("returns null when matching fields render empty", () => {
    expect(
      getAttendeeSubtitleDetail(
        [value(field({ id: "role", label: "Role" }), "   ")],
        labels,
      ),
    ).toBeNull();
  });
});
