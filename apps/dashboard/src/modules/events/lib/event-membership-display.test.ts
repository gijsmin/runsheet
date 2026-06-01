import { describe, expect, it } from "vitest";
import { formatMemberOption } from "@/modules/events/lib/event-membership-display";

describe("formatMemberOption", () => {
  it("renders name and email side by side when they differ", () => {
    expect(
      formatMemberOption({
        id: "m1",
        user: {
          id: "u1",
          firstName: "Ada",
          lastName: "Lovelace",
          email: "ada@example.com",
          avatar: null,
        },
      } as Parameters<typeof formatMemberOption>[0]),
    ).toBe("Ada Lovelace ada@example.com");
  });

  it("returns just the email when no name is set", () => {
    expect(
      formatMemberOption({
        id: "m2",
        user: {
          id: "u2",
          firstName: null,
          lastName: null,
          email: "alex@example.com",
          avatar: null,
        },
      } as Parameters<typeof formatMemberOption>[0]),
    ).toBe("alex@example.com");
  });

  it("returns just the email when the name equals the email", () => {
    expect(
      formatMemberOption({
        id: "m3",
        user: {
          id: "u3",
          firstName: "alex@example.com",
          lastName: null,
          email: "alex@example.com",
          avatar: null,
        },
      } as Parameters<typeof formatMemberOption>[0]),
    ).toBe("alex@example.com");
  });
});
