import { beforeEach, describe, expect, it } from "vitest";
import {
  describeSyncStatus,
  getSyncStatus,
  isConnected,
  SYNC_BANNER_LABELS,
  type SyncStatus,
  updateSyncStatus,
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
    expect(describeSyncStatus(status({ phase: "pulling" }))).toBe("syncing");
    expect(describeSyncStatus(status({ pendingCount: 1 }))).toBe("pending");
    expect(describeSyncStatus(status())).toBe("upToDate");
  });

  it("keeps an actionable problem visible while a sync is running", () => {
    // Progress must never blink over a failure the operator has to resolve.
    expect(
      describeSyncStatus(status({ phase: "pushing", failedCount: 1 })),
    ).toBe("failed");
    expect(
      describeSyncStatus(status({ phase: "pulling", conflictCount: 1 })),
    ).toBe("conflict");
  });

  it("uses plain-language labels without implementation terms", () => {
    for (const label of Object.values(SYNC_BANNER_LABELS)) {
      expect(label).not.toMatch(
        /\b(server|database|payload|outbox|operation|migration|sync|queued|pending)\b/i,
      );
    }
  });
});

describe("isConnected", () => {
  it("requires both the interface and the API", () => {
    expect(isConnected(status())).toBe(true);
    expect(isConnected(status({ deviceOnline: false }))).toBe(false);
    expect(isConnected(status({ apiReachable: false }))).toBe(false);
  });
});

describe("updateSyncStatus", () => {
  beforeEach(() => {
    updateSyncStatus(status());
  });

  it("ignores a no-op patch, so acking 50 operations wakes subscribers once", () => {
    // A fresh status object is what notifies useSyncExternalStore; identity
    // holding steady is the observable proof that no listener ran.
    const before = getSyncStatus();
    updateSyncStatus({ apiReachable: true });
    expect(getSyncStatus()).toBe(before);

    updateSyncStatus({ apiReachable: false });
    expect(getSyncStatus()).not.toBe(before);
    expect(getSyncStatus().apiReachable).toBe(false);
  });
});
