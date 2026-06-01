import type { GuestlistRecord } from "@/modules/guestlists/api/use-guestlists";

/** Detail-pane state for Settings → Guestlists, derived from the route params. */
export type GuestlistDetailMode =
  | { kind: "empty" }
  | { kind: "create" }
  | { kind: "edit"; guestlist: GuestlistRecord }
  | { kind: "not-found" };
