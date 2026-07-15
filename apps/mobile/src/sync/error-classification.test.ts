import { describe, expect, it } from "vitest";
import {
  classifyDispatchError,
  isConnectivityCategory,
} from "./error-classification";

describe("classifyDispatchError", () => {
  it("retries connectivity and transient server failures forever", () => {
    for (const category of [
      "offline",
      "poorConnection",
      "timeout",
      "rateLimited",
      "serverFailure",
    ] as const) {
      expect(classifyDispatchError(category, "ITEM_ISSUE")).toBe("retryable");
    }
    expect(isConnectivityCategory("offline")).toBe(true);
    expect(isConnectivityCategory("rateLimited")).toBe(false);
  });

  it("pauses the queue on auth failures", () => {
    expect(classifyDispatchError("unauthenticated", "CHECK_IN")).toBe("auth");
    expect(classifyDispatchError("sessionExpired", "REMARK_CREATE")).toBe(
      "auth",
    );
  });

  it("treats a not-found unit as the removal's desired end state — only for removal", () => {
    expect(classifyDispatchError("notFound", "ITEM_REMOVE")).toBe(
      "success_equivalent",
    );
    expect(classifyDispatchError("notFound", "ITEM_ISSUE")).toBe("permanent");
    expect(classifyDispatchError("notFound", "REMARK_UPDATE")).toBe(
      "permanent",
    );
  });

  it("quarantines a replayed operation id with a different payload", () => {
    expect(
      classifyDispatchError(
        "conflict",
        "ITEM_ASSIGN",
        "IDEMPOTENCY_PAYLOAD_MISMATCH",
      ),
    ).toBe("needs_review");
  });

  it("acks an already-checked-in conflict as success-equivalent", () => {
    expect(
      classifyDispatchError("conflict", "CHECK_IN", "ALREADY_CHECKED_IN"),
    ).toBe("success_equivalent");
  });

  it("routes an attendee edit version mismatch to domain reconciliation", () => {
    expect(
      classifyDispatchError(
        "conflict",
        "ATTENDEE_UPDATE",
        "ATTENDEE_VERSION_MISMATCH",
      ),
    ).toBe("conflict");
  });

  it("marks item, remark, and decision domain rejections as visible permanent failures, not client-bug quarantine", () => {
    for (const type of [
      "ATTENDEE_RESTORE",
      "ATTENDEE_APPROVE",
      "ATTENDEE_DECLINE",
      "ITEM_ASSIGN",
      "ITEM_REMOVE",
      "ITEM_APPROVE",
      "ITEM_DECLINE",
      "ITEM_REVOKE",
      "ITEM_ISSUE",
      "ITEM_UNDO_ISSUE",
      "REMARK_CREATE",
      "REMARK_UPDATE",
    ] as const) {
      expect(
        classifyDispatchError(
          "conflict",
          type,
          "ASSIGNED_ITEM_INVALID_TRANSITION",
        ),
      ).toBe("permanent");
    }
  });

  it("quarantines unmatched conflicts and corrupt outbox rows", () => {
    expect(
      classifyDispatchError("conflict", "CHECK_IN", "SOMETHING_ELSE"),
    ).toBe("needs_review");
    expect(
      classifyDispatchError(
        "localDbFailure",
        "CHECK_IN",
        "CORRUPT_OUTBOX_DATA",
      ),
    ).toBe("needs_review");
    expect(classifyDispatchError("localDbFailure", "CHECK_IN")).toBe(
      "retryable",
    );
  });

  it("keeps forbidden and validation permanent", () => {
    expect(classifyDispatchError("forbidden", "ITEM_APPROVE")).toBe(
      "permanent",
    );
    expect(classifyDispatchError("validation", "ITEM_ASSIGN")).toBe(
      "permanent",
    );
  });
});
