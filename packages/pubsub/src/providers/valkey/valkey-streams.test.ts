import { describe, expect, it, vi } from "vitest";
import { readStreamStats } from "./valkey-streams";

describe("readStreamStats", () => {
  it("reads length, pending count, and oldest pending message age", async () => {
    const conn = {
      xlen: vi.fn().mockResolvedValue(12),
      xpending: vi
        .fn()
        .mockResolvedValue([3, "1767225600000-0", "1767225601000-0", []]),
    };

    await expect(
      readStreamStats(conn as never, "runsheet:stream:email", "worker", {
        now: () => 1767225605000,
      }),
    ).resolves.toEqual({
      length: 12,
      oldestPendingAgeMs: 5000,
      pending: 3,
    });
  });

  it("treats a missing consumer group as zero pending", async () => {
    const conn = {
      xlen: vi.fn().mockResolvedValue(4),
      xpending: vi.fn().mockRejectedValue(new Error("NOGROUP No such key")),
    };

    await expect(
      readStreamStats(conn as never, "runsheet:stream:email", "worker"),
    ).resolves.toEqual({
      length: 4,
      oldestPendingAgeMs: null,
      pending: 0,
    });
  });
});
