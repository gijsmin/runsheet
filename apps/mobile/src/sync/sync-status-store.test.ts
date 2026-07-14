import { describe, expect, it } from "vitest";
import {
  describeSyncStatus,
  SYNC_BANNER_LABELS,
  type SyncStatus,
} from "./sync-status-store";

const status = (patch: Partial<SyncStatus> = {}): SyncStatus => ({
  phase: "idle",
  progress: null,
  lastSyncAt: null,
  lastError: null,
  pendingCount: 0,
  failedCount: 0,
  conflictCount: 0,
  authPaused: false,
  deviceOnline: true,
  apiReachable: true,
  ...patch,
});

describe("describeSyncStatus", () => {
  it("prioritizes the state that needs the clearest action", () => {
    expect(
      describeSyncStatus(
        status({ deviceOnline: false, conflictCount: 1, pendingCount: 1 }),
      ),
    ).toBe("offline");
    expect(describeSyncStatus(status({ phase: "pulling" }))).toBe("syncing");
    expect(describeSyncStatus(status({ conflictCount: 1 }))).toBe("conflict");
    expect(describeSyncStatus(status({ authPaused: true }))).toBe(
      "authenticationPaused",
    );
    // A paused queue outranks a generic failure.
    expect(
      describeSyncStatus(status({ authPaused: true, failedCount: 1 })),
    ).toBe("authenticationPaused");
    expect(describeSyncStatus(status({ failedCount: 1 }))).toBe("failed");
    expect(describeSyncStatus(status({ apiReachable: false }))).toBe(
      "poorConnection",
    );
    expect(describeSyncStatus(status({ pendingCount: 1 }))).toBe("pending");
  });

  it("uses plain-language labels without implementation terms", () => {
    for (const label of Object.values(SYNC_BANNER_LABELS)) {
      expect(label).not.toMatch(
        /\b(server|database|payload|outbox|operation|migration|sync)\b/i,
      );
    }
  });
});
