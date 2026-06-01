import { describe, expect, it, vi } from "vitest";
import { formatRelativeInviteTime } from "@/modules/workspaces/members/lib/format-invite";

const t = ((key: string, args?: Record<string, unknown>) =>
  args ? `${key}:${JSON.stringify(args)}` : key) as ReturnType<
  typeof import("@runsheet/i18n").useTranslation
>;

describe("formatRelativeInviteTime", () => {
  it("returns the today key when the invite is within 24 hours", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-26T12:00:00Z"));
    expect(formatRelativeInviteTime("2026-05-26T11:00:00Z", t)).toBe(
      "members.drawer.relativeToday",
    );
    vi.useRealTimers();
  });

  it("returns the days-ago key when the invite is older than 24 hours", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-26T12:00:00Z"));
    expect(formatRelativeInviteTime("2026-05-23T12:00:00Z", t)).toBe(
      'members.drawer.relativeDaysAgo:{"count":3}',
    );
    vi.useRealTimers();
  });

  it("clamps the day count to at least 1 when over 24h but rounding down to 0", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-26T12:00:00Z"));
    expect(formatRelativeInviteTime("2026-05-25T11:59:00Z", t)).toBe(
      'members.drawer.relativeDaysAgo:{"count":1}',
    );
    vi.useRealTimers();
  });
});
