import { describe, expect, it } from "vitest";
import type { StoredCustomField } from "../attendee.types";
import { conflictFieldPresentations } from "./attendee-conflict-presentation";

const context = {
  customFields: [
    {
      id: "cf-access",
      label: "Access",
      type: "MULTI_SELECT",
      required: false,
      sortOrder: 1,
      status: "ACTIVE",
      options: [],
    } as unknown as StoredCustomField,
  ],
  guestlists: [
    { id: "gl-1", name: "Crew" },
    { id: "gl-2", name: "Guests" },
  ],
  dates: [
    {
      id: "d1",
      startsAt: "2026-07-12T06:00:00Z",
      name: "Show Day 1",
    },
  ],
  timezone: "Europe/Brussels",
};

describe("conflictFieldPresentations", () => {
  it("renders each conflicting field with both values, human-readable", () => {
    const presentations = conflictFieldPresentations(
      {
        fields: ["name", "guestlistId", "customFieldValues:cf-access"],
        serverSnapshot: {
          name: "Yuki Aelbrecht",
          guestlistId: "gl-2",
          customFieldValues: [
            {
              customFieldId: "cf-access",
              value: ["Backstage", "Rigging", "Production yard"],
            },
          ],
        },
        localSnapshot: {
          name: "Yuki A.",
          guestlistId: "gl-1",
          customFieldValues: [
            { customFieldId: "cf-access", value: ["Backstage", "Rigging"] },
          ],
        },
      },
      context,
    );

    expect(presentations).toHaveLength(3);
    expect(presentations[0]).toMatchObject({
      label: "Name",
      serverValue: "Yuki Aelbrecht",
      localValue: "Yuki A.",
      anchor: { kind: "name" },
    });
    expect(presentations[1]).toMatchObject({
      label: "Guestlist",
      serverValue: "Guests",
      localValue: "Crew",
    });
    expect(presentations[2]).toMatchObject({
      label: "Access",
      serverValue: "Backstage · Rigging · Production yard",
      localValue: "Backstage · Rigging",
      anchor: { kind: "customField", customFieldId: "cf-access" },
    });
  });

  it("renders event dates through their names and empties honestly", () => {
    const presentations = conflictFieldPresentations(
      {
        fields: ["eventDateIds", "email"],
        serverSnapshot: { eventDateIds: ["d1"], email: null },
        localSnapshot: { eventDateIds: [], email: "yuki@example.com" },
      },
      context,
    );
    expect(presentations[0]).toMatchObject({
      label: "Event dates",
      serverValue: "Show Day 1",
      localValue: "(empty)",
    });
    expect(presentations[1]).toMatchObject({
      serverValue: "(empty)",
      localValue: "yuki@example.com",
    });
  });

  it("skips the deletion sentinel — that case stays a card, not a field row", () => {
    expect(
      conflictFieldPresentations(
        {
          fields: ["__deleted__"],
          serverSnapshot: { deleted: true },
          localSnapshot: { name: "X" },
        },
        context,
      ),
    ).toEqual([]);
  });
});
