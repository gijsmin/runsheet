import type { EventDate } from "@runsheet/database";
import { describe, expect, it } from "vitest";
import { eventFieldResolvers } from "./fields";
import type { EventParent } from "./mapper";

const eventParent: EventParent = {
  id: "evt_1",
  workspaceId: "ws_1",
  slug: "mainstage",
  imageFileId: null,
  name: "Mainstage",
  description: null,
  location: null,
  timezone: "Europe/Amsterdam",
  status: "DRAFT",
  scheduleState: null,
  archivedAt: null,
  deletedAt: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};

describe("eventFieldResolvers", () => {
  it("loads and maps nested event dates", async () => {
    const dates = [
      {
        id: "date_1",
        startsAt: new Date("2026-06-01T10:00:00.000Z"),
        endsAt: new Date("2026-06-01T11:00:00.000Z"),
        name: "Doors",
        isShowDay: true,
      },
    ] as EventDate[];
    const resolver = (
      eventFieldResolvers as {
        dates?: (
          parent: EventParent,
          args: unknown,
          ctx: {
            loaders: {
              eventDatesByEventId: {
                load: (eventId: string) => Promise<EventDate[]>;
              };
            };
          },
        ) => Promise<unknown>;
      }
    ).dates;

    expect(resolver).toBeTypeOf("function");
    await expect(
      resolver?.(
        eventParent,
        {},
        {
          loaders: {
            eventDatesByEventId: {
              load: async (eventId: string) => {
                expect(eventId).toBe("evt_1");
                return dates;
              },
            },
          },
        },
      ),
    ).resolves.toEqual([
      {
        id: "date_1",
        startsAt: dates[0]?.startsAt,
        endsAt: dates[0]?.endsAt,
        name: "Doors",
        isShowDay: true,
      },
    ]);
  });
});
