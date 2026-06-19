import { describe, expect, it } from "vitest";
import { deriveCheckInState } from "./check-in-status";
import type { CheckInAttendeeStatus } from "./types";

const input = (overrides: Partial<Parameters<typeof deriveCheckInState>[0]>) =>
  deriveCheckInState({
    status: "APPROVED" as CheckInAttendeeStatus,
    checkedIn: false,
    checkedInAt: null,
    attendingActiveDate: true,
    single: false,
    issuableCount: 0,
    permissions: { canApprove: true, canIssueItems: true },
    ...overrides,
  });

describe("deriveCheckInState", () => {
  it("checked-in attendees show the checked-in action and can still issue items", () => {
    const state = input({
      checkedIn: true,
      checkedInAt: "2026-06-20T08:10:00Z",
    });
    expect(state.action).toEqual({
      kind: "checked-in",
      at: "2026-06-20T08:10:00Z",
    });
    expect(state.canIssueItems).toBe(true);
    expect(state.blocker).toBeNull();
  });

  it("declined attendees are blocked from check-in and issuing", () => {
    const state = input({ status: "DECLINED" });
    expect(state.blocker).toEqual({ kind: "declined" });
    expect(state.action).toEqual({ kind: "disabled", reason: "declined" });
    expect(state.canIssueItems).toBe(false);
  });

  it("pending attendees require approval for check-in but can still issue items", () => {
    const withPermission = input({ status: "PENDING" });
    expect(withPermission.blocker).toEqual({
      kind: "pending",
      canApprove: true,
    });
    expect(withPermission.action).toEqual({ kind: "approve-and-check-in" });
    // Issuing is NOT gated on attendee approval — it follows the issue permission.
    expect(withPermission.canIssueItems).toBe(true);

    const withoutApproval = input({
      status: "PENDING",
      permissions: { canApprove: false, canIssueItems: true },
    });
    expect(withoutApproval.action).toEqual({
      kind: "disabled",
      reason: "needs-approval",
    });
    expect(withoutApproval.canIssueItems).toBe(true);

    const withoutIssuePermission = input({
      status: "PENDING",
      permissions: { canApprove: true, canIssueItems: false },
    });
    expect(withoutIssuePermission.canIssueItems).toBe(false);
  });

  it("approved off-active-date attendees warn and offer check-in-anyway", () => {
    const state = input({ attendingActiveDate: false });
    expect(state.warnings).toContainEqual({ kind: "off-date" });
    expect(state.action).toEqual({ kind: "check-in-anyway" });
    expect(state.canIssueItems).toBe(true);
  });

  it("warns about unissued items without blocking check-in", () => {
    const state = input({ issuableCount: 2 });
    expect(state.warnings).toContainEqual({ kind: "required-items", count: 2 });
    expect(state.action).toEqual({ kind: "check-in" });
  });

  it("single-date events never warn about active-date attendance", () => {
    const state = input({ single: true, attendingActiveDate: true });
    expect(state.warnings).toHaveLength(0);
    expect(state.action).toEqual({ kind: "check-in" });
  });
});
