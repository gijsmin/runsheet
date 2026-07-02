import type { DrawerRoleOption } from "@/components/drawer/member-drawer-role-card";

export type EventOption = {
  id: string;
  name: string;
  dates?: ReadonlyArray<{ startsAt: string | Date }> | null;
};

export type InvitationEventAccessRow = {
  event: {
    id: string;
    name: string;
    status?: string | null;
    archivedAt?: string | Date | null;
    deletedAt?: string | Date | null;
    dates?: ReadonlyArray<{ startsAt: string | Date }> | null;
  };
  role: {
    id: string;
    name: string;
    isDeleted?: boolean | null;
    deletedAt?: string | Date | null;
  };
};

export type GrantHandlers = {
  onAddGrant: (grant: { eventId: string; roleId: string }) => void;
  onRemoveGrant: (grant: { eventId: string; roleId: string }) => void;
  onChangeRole: (args: {
    eventId: string;
    currentRoleId: string;
    nextRoleId: string;
  }) => void;
};

export type EditorMode = { kind: "drawer" | "dialog" } & GrantHandlers;

export type EventAccessPagination =
  | {
      hasMore: boolean;
      loading: boolean;
      onLoadMore: () => void;
    }
  | undefined;

export type { DrawerRoleOption };
