import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AppDb } from "@/db/client";
import {
  evictEventData,
  evictWorkspaceData,
} from "@/db/maintenance";
import { AppError } from "@/lib/app-error";
import { runPull, runWorkspacePull } from "./pull-runner";
import {
  configureSyncCoordinator,
  registerPushRunner,
  runSync,
} from "./sync-coordinator";
import type { SyncTransport } from "./sync-transport.types";

vi.stubGlobal("__DEV__", false);

vi.mock("@/db/maintenance", () => ({
  evictEventData: vi.fn(),
  evictWorkspaceData: vi.fn(),
  isLocalDataOwnedBy: vi.fn(() => true),
}));
vi.mock("@/lib/connectivity", () => ({
  isDeviceOnline: vi.fn(async () => true),
}));
vi.mock("./pull-runner", () => ({
  runPull: vi.fn(async () => true),
  runWorkspacePull: vi.fn(async () => true),
}));

const db = {} as AppDb;
const transport = {} as SyncTransport;
const scope = {
  accountId: "user-1",
  workspaceId: "ws-1",
  workspaceSlug: "workspace",
  eventId: "ev-1",
};

beforeEach(() => {
  vi.clearAllMocks();
  configureSyncCoordinator({ db, transport });
  registerPushRunner(null);
});

describe("runSync access eviction", () => {
  it("evicts a whole workspace when workspace refresh is forbidden", async () => {
    vi.mocked(runWorkspacePull).mockRejectedValueOnce(
      new AppError({ category: "forbidden", message: "revoked" }),
    );

    await runSync(scope, "manual");

    expect(evictWorkspaceData).toHaveBeenCalledWith(db, scope.workspaceId);
    expect(evictEventData).not.toHaveBeenCalled();
  });

  it("evicts only the event when event refresh is forbidden", async () => {
    vi.mocked(runWorkspacePull).mockResolvedValueOnce(true);
    vi.mocked(runPull).mockRejectedValueOnce(
      new AppError({ category: "forbidden", message: "revoked" }),
    );

    await runSync(scope, "manual");

    expect(evictEventData).toHaveBeenCalledWith(db, scope.eventId);
    expect(evictWorkspaceData).not.toHaveBeenCalled();
  });
});
