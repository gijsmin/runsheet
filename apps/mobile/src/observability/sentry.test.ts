import { describe, expect, it } from "vitest";
import { scrubBreadcrumb, scrubEvent } from "./sanitization";

describe("Sentry sanitizers", () => {
  it("removes identity, request, extras, tags, and token query values", async () => {
    const event = scrubEvent({
      message: "failed https://example.test/reset?token=secret",
      user: { id: "user-1", email: "person@example.test" },
      request: { url: "https://example.test?a=1" },
      extra: { attendeeId: "attendee-1" },
      tags: { workspaceId: "workspace-1" },
    });

    expect(event?.user).toBeUndefined();
    expect(event?.request).toBeUndefined();
    expect(event?.extra).toBeUndefined();
    expect(event?.tags).toBeUndefined();
    expect(event?.message).toBe("failed https://example.test/reset?[Filtered]");
    expect(JSON.stringify(event)).not.toContain("secret");
  });

  it("allowlists breadcrumb metrics and drops record identifiers", () => {
    const breadcrumb = scrubBreadcrumb({
      category: "sync",
      data: {
        operation: "pull",
        count: 100,
        attendeeId: "attendee-1",
        authorization: "Bearer secret",
      },
    });

    expect(breadcrumb?.data).toEqual({ operation: "pull", count: 100 });
  });
});
