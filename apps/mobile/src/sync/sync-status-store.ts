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
  status = { ...status, ...patch };
  for (const listener of listeners) listener();
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useSyncStatus = (): SyncStatus =>
  useSyncExternalStore(subscribe, getSyncStatus);

export type SyncBannerState =
  | "offline"
  | "authenticationPaused"
  | "poorConnection"
  | "syncing"
  | "pending"
  | "failed"
  | "conflict"
  | "upToDate";

/** One shared descriptor for the banner, indicator, and sync screen. */
export const describeSyncStatus = (current: SyncStatus): SyncBannerState => {
  if (!current.deviceOnline) return "offline";
  if (current.phase !== "idle") return "syncing";
  if (current.conflictCount > 0) return "conflict";
  // A paused queue is a distinct, recoverable state — "sign in again", not a
  // generic failure — so surface it before failed.
  if (current.authPaused) return "authenticationPaused";
  if (current.lastError || current.failedCount > 0) return "failed";
  if (!current.apiReachable) return "poorConnection";
  if (current.pendingCount > 0) return "pending";
  return "upToDate";
};

export const SYNC_BANNER_LABELS: Record<SyncBannerState, string> = {
  offline: "Offline — work stays on this device",
  authenticationPaused: "Sign in again to keep saving",
  poorConnection: "Connection problem — try again",
  syncing: "Saving and checking for updates…",
  pending: "Waiting to save online",
  failed: "Couldn't save all changes",
  conflict: "Choose which changes to keep",
  upToDate: "All changes saved",
};
