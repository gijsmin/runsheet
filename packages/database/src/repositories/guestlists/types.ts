import type { GuestlistStatus } from "../../enums";
import type { NewGuestlist } from "../../schema";

export type CreateGuestlistInput = Pick<
  NewGuestlist,
  "workspaceId" | "eventId" | "name" | "slug" | "codePrefix" | "sortOrder"
> &
  Partial<
    Pick<
      NewGuestlist,
      | "description"
      | "color"
      | "briefingTemplateId"
      | "createdByUserId"
      | "updatedByUserId"
    >
  >;

export type UpdateGuestlistInput = Partial<
  Pick<
    NewGuestlist,
    "name" | "slug" | "codePrefix" | "description" | "color" | "updatedByUserId"
  >
>;

export type ListGuestlistsFilter = {
  status?: GuestlistStatus;
  includeDeleted?: boolean;
};

export type LargestEventGuestlistCount = {
  eventId: string | null;
  eventName: string | null;
  count: number;
};
