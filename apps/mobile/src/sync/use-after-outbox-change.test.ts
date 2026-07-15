import { describe, expect, it } from "vitest";
import {
  isCurrentOutboxScope,
  type OutboxActionScope,
} from "./outbox-action-scope";

const current: OutboxActionScope = {
  accountId: "user-1",
  workspaceId: "ws-1",
  eventId: "ev-1",
};

describe("isCurrentOutboxScope", () => {
  it("accepts only an exact active account, workspace, and event match", () => {
    expect(isCurrentOutboxScope(current, current)).toBe(true);
    expect(
      isCurrentOutboxScope({ ...current, accountId: "user-2" }, current),
    ).toBe(false);
    expect(
      isCurrentOutboxScope({ ...current, workspaceId: "ws-2" }, current),
    ).toBe(false);
    expect(isCurrentOutboxScope({ ...current, eventId: "ev-2" }, current)).toBe(
      false,
    );
    expect(isCurrentOutboxScope(null, current)).toBe(false);
    expect(isCurrentOutboxScope(current, null)).toBe(false);
  });
});
