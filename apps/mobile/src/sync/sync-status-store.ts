import { useSyncExternalStore } from "react";
import type { AppErrorCategory } from "@/lib/app-error";

type SyncPhase = "idle" | "pushing" | "pulling";

export type SyncStatus = {
  phase: SyncPhase;
  /** Initial-pull progress; null outside a paginated download. */
  progress: { page: number; totalCount: number | null } | null;
  lastSyncAt: string | null;
  lastError: { category: AppErrorCategory; message: string } | null;
  pendingCount: number;
  failedCount: number;
  conflictCount: number;
  /** Queue paused awaiting a valid session (refresh pending/failed). */
  authPaused: boolean;
  /** Interface-level connectivity (expo-network). */
  deviceOnline: boolean;
  /** Refined by actual request outcomes: false after timeouts/failures. */
  apiReachable: boolean;
};

const initialStatus: SyncStatus = {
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
};

let status: SyncStatus = initialStatus;
const listeners = new Set<() => void>();

export const getSyncStatus = (): SyncStatus => status;

export const updateSyncStatus = (patch: Partial<SyncStatus>): void => {
  // The push loop re-asserts `apiReachable` on every acked operation; without
  // this guard a 50-operation drain would wake every subscriber 50 times.
  const keys = Object.keys(patch) as (keyof SyncStatus)[];
  if (keys.every((key) => Object.is(status[key], patch[key]))) return;
  status = { ...status, ...patch };
  for (const listener of listeners) listener();
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useSyncStatus = (): SyncStatus =>
  useSyncExternalStore(subscribe, getSyncStatus);

/**
 * Can a local change reach the server right now? The interface has to be up
 * *and* the API answering — a failed send flips `apiReachable` off, which is
 * what turns every unsent change orange (see `deliveryState`).
 */
export const isConnected = (current: SyncStatus): boolean =>
  current.deviceOnline && current.apiReachable;

export type SyncBannerState =
  | "offline"
  | "authenticationPaused"
  | "poorConnection"
  | "syncing"
  | "pending"
  | "failed"
  | "conflict"
  | "upToDate";

/**
 * One shared descriptor for the banner and the Saved-data screen. Ordered so a
 * problem the operator can act on always outranks progress: a sync running over
 * a failed queue must keep reading "needs attention", not blink to "checking".
 */
export const describeSyncStatus = (current: SyncStatus): SyncBannerState => {
  if (!current.deviceOnline) return "offline";
  if (current.conflictCount > 0) return "conflict";
  // A paused queue is a distinct, recoverable state — "sign in again", not a
  // generic failure — so surface it before failed.
  if (current.authPaused) return "authenticationPaused";
  if (current.lastError || current.failedCount > 0) return "failed";
  if (!current.apiReachable) return "poorConnection";
  if (current.phase !== "idle") return "syncing";
  if (current.pendingCount > 0) return "pending";
  return "upToDate";
};

export const SYNC_BANNER_LABELS: Record<SyncBannerState, string> = {
  offline: "Working offline · changes will update automatically",
  authenticationPaused: "Sign in again to keep updating online",
  poorConnection: "Can’t reach Runsheet — changes are saved on this device",
  syncing: "Checking for updates…",
  pending: "Saved on this device",
  failed: "Some updates need attention",
  conflict: "Choose which changes to keep",
  upToDate: "Up to date",
};
