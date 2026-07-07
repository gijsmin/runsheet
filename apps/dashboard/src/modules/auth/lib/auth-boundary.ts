import type { AppBootstrapState } from "@/modules/auth/lib/app-bootstrap-state";

export type AuthBoundaryKey = `user:${string}` | "unauthenticated";

export const getAuthBoundaryKey = (
  state: AppBootstrapState,
): AuthBoundaryKey | null => {
  if (state.status === "authenticated") return `user:${state.me.id}`;
  if (state.status === "unauthenticated") return "unauthenticated";
  return null;
};

export const shouldResetAuthBoundary = (
  previous: AuthBoundaryKey | null,
  next: AuthBoundaryKey | null,
): boolean =>
  previous !== null &&
  next !== null &&
  previous !== "unauthenticated" &&
  next !== "unauthenticated" &&
  previous !== next;
