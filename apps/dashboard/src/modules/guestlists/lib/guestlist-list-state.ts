import type { GuestlistRecord } from "@/modules/guestlists/api/use-guestlists";
import type { GuestlistDetailMode } from "@/modules/guestlists/components/types";
import type { GuestlistEditorRouteState } from "@/modules/guestlists/lib/guestlist-route-state";

export type PendingGuestlistAction =
  | { kind: "select"; guestlistId: string }
  | { kind: "create" }
  | { kind: "close" }
  | { kind: "archive"; guestlistId: string }
  | { kind: "restore"; guestlistId: string };

export const guestlistActionWouldDiscardDetails = (args: {
  detailsDirty: boolean;
  routeState: GuestlistEditorRouteState;
  action: PendingGuestlistAction;
}): boolean => {
  if (!args.detailsDirty) return false;
  if (args.action.kind === "select") {
    return (
      args.routeState.kind === "create" ||
      (args.routeState.kind === "edit" &&
        args.action.guestlistId !== args.routeState.guestlistId)
    );
  }
  if (args.action.kind === "create") return true;
  if (args.action.kind === "close") return true;
  return (
    args.routeState.kind === "edit" &&
    args.action.guestlistId === args.routeState.guestlistId
  );
};

export const getGuestlistDetailMode = (args: {
  routeState: GuestlistEditorRouteState;
  selectedGuestlist: GuestlistRecord | null;
  fetching: boolean;
  guestlistCount: number;
}): GuestlistDetailMode => {
  if (args.routeState.kind === "create") return { kind: "create" };
  if (args.selectedGuestlist) {
    return { kind: "edit", guestlist: args.selectedGuestlist };
  }
  if (args.routeState.kind === "edit") {
    return args.fetching && args.guestlistCount === 0
      ? { kind: "empty" }
      : { kind: "not-found" };
  }
  return { kind: "empty" };
};
