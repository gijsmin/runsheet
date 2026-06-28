import { describe, expect, it } from "vitest";
import type { BriefingData } from "./briefing-data";
import { resolveSubject } from "./resolve-subject";

const data = (): BriefingData => ({
  attendee: {
    name: "Ada Lovelace",
    email: "ada@example.com",
    status: "approved",
    source: "internal",
  } as unknown as BriefingData["attendee"],
  guestlist: {
    id: "gl-1",
    name: "Crew",
  } as unknown as BriefingData["guestlist"],
  event: { name: "Launch Night" } as unknown as BriefingData["event"],
  customFieldValues: new Map(),
  customFields: [],
  assignedItems: [],
  eventDates: [],
});

describe("resolveSubject", () => {
  it("resolves a single allowed variable placeholder", () => {
    expect(resolveSubject("{{ event.name }}", data())).toBe("Launch Night");
  });

  it("resolves attendee variables and tolerates inner whitespace", () => {
    expect(resolveSubject("Hi {{attendee.firstName}}", data())).toBe("Hi Ada");
    expect(resolveSubject("{{  attendee.fullName  }}", data())).toBe(
      "Ada Lovelace",
    );
  });

  it("resolves mixed text + multiple placeholders", () => {
    expect(
      resolveSubject(
        "Welcome {{ attendee.firstName }} to {{ event.name }}!",
        data(),
      ),
    ).toBe("Welcome Ada to Launch Night!");
  });

  it("renders variables not allowed for the attendee context as empty", () => {
    // order.* is an order-context variable — not resolvable for an attendee.
    expect(resolveSubject("Ref {{ order.total }}", data())).toBe("Ref ");
  });

  it("renders unknown or malformed placeholders as empty (never errors)", () => {
    expect(resolveSubject("{{ nope.nope }}", data())).toBe("");
    expect(resolveSubject("x {{ name }} y", data())).toBe("x  y");
    expect(resolveSubject("{{}}", data())).toBe("");
  });

  it("returns plain text unchanged when there are no placeholders", () => {
    expect(resolveSubject("You're confirmed", data())).toBe("You're confirmed");
    expect(resolveSubject("", data())).toBe("");
  });
});
