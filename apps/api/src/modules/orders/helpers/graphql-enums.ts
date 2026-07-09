import type {
  ItemRequestScope as GqlItemRequestScope,
  OrderApprovalMode as GqlOrderApprovalMode,
  OrderStatus as GqlOrderStatus,
} from "@generated/resolvers";
import type {
  ItemRequestScope,
  OrderApprovalMode,
  OrderStatus,
} from "@runsheet/database";

const ORDER_STATUS_TO_GQL: Record<OrderStatus, GqlOrderStatus> = {
  draft: "DRAFT",
  sent: "SENT",
  submitted: "SUBMITTED",
  changes_requested: "CHANGES_REQUESTED",
  approved: "APPROVED",
  declined: "DECLINED",
  closed: "CLOSED",
};

const ORDER_STATUS_FROM_GQL: Record<GqlOrderStatus, OrderStatus> = {
  DRAFT: "draft",
  SENT: "sent",
  SUBMITTED: "submitted",
  CHANGES_REQUESTED: "changes_requested",
  APPROVED: "approved",
  DECLINED: "declined",
  CLOSED: "closed",
};

const APPROVAL_MODE_TO_GQL: Record<OrderApprovalMode, GqlOrderApprovalMode> = {
  auto_approval: "AUTO_APPROVAL",
  manual_review: "MANUAL_REVIEW",
};

const SCOPE_TO_GQL: Record<ItemRequestScope, GqlItemRequestScope> = {
  attendee: "ATTENDEE",
  order: "ORDER",
};

const SCOPE_FROM_GQL: Record<GqlItemRequestScope, ItemRequestScope> = {
  ATTENDEE: "attendee",
  ORDER: "order",
};

export const toGqlOrderStatus = (value: OrderStatus): GqlOrderStatus =>
  ORDER_STATUS_TO_GQL[value];
export const fromGqlOrderStatus = (value: GqlOrderStatus): OrderStatus =>
  ORDER_STATUS_FROM_GQL[value];
export const toGqlOrderApprovalMode = (
  value: OrderApprovalMode,
): GqlOrderApprovalMode => APPROVAL_MODE_TO_GQL[value];
export const toGqlItemRequestScope = (
  value: ItemRequestScope,
): GqlItemRequestScope => SCOPE_TO_GQL[value];
export const fromGqlItemRequestScope = (
  value: GqlItemRequestScope,
): ItemRequestScope => SCOPE_FROM_GQL[value];
