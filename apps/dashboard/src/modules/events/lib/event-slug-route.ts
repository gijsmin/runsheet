import type { AppErrorCode } from "@/lib/app-error";

/** True only for transport/unexpected errors; access/existence errors stay not-found-safe in the event shell. */
export const isTransportAppError = (code: AppErrorCode | null): boolean =>
  code === "NETWORK_ERROR" || code === "UNKNOWN";
