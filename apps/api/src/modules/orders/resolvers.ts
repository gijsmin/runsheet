import type {
  MutationResolvers,
  QueryResolvers,
  Resolvers,
} from "@generated/resolvers";
import {
  orderFieldResolvers,
  orderItemAllocationFieldResolvers,
  orderItemRequestFieldResolvers,
} from "./fields";
import { approveOrderResolver } from "./mutations/approve-order";
import { closeOrderResolver } from "./mutations/close-order";
import { createOrderResolver } from "./mutations/create-order";
import { declineOrderResolver } from "./mutations/decline-order";
import { deleteOrderResolver } from "./mutations/delete-order";
import {
  approveOrderItemRequestsResolver,
  declineOrderItemRequestsResolver,
  restoreOrderItemRequestsResolver,
  revokeOrderItemRequestsResolver,
} from "./mutations/order-item-request-status";
import { regenerateOrderAccessKeyResolver } from "./mutations/regenerate-order-access-key";
import { reopenOrderResolver } from "./mutations/reopen-order";
import { requestOrderChangesResolver } from "./mutations/request-order-changes";
import { resendOrderInviteResolver } from "./mutations/resend-order-invite";
import { revealOrderPortalLinkResolver } from "./mutations/reveal-order-portal-link";
import { revokeOrderPortalResolver } from "./mutations/revoke-order-portal";
import { sendOrderResolver } from "./mutations/send-order";
import { updateOrderResolver } from "./mutations/update-order";
import { orderResolver } from "./queries/order";
import { orderTemplatePreviewResolver } from "./queries/order-template-preview";
import { ordersResolver } from "./queries/orders";

type OrderQueryKey = "orders" | "order" | "orderTemplatePreview";

type OrderMutationKey =
  | "createOrder"
  | "updateOrder"
  | "deleteOrder"
  | "sendOrder"
  | "approveOrder"
  | "declineOrder"
  | "requestOrderChanges"
  | "reopenOrder"
  | "closeOrder"
  | "regenerateOrderAccessKey"
  | "revokeOrderPortal"
  | "revealOrderPortalLink"
  | "resendOrderInvite"
  | "approveOrderItemRequests"
  | "declineOrderItemRequests"
  | "revokeOrderItemRequests"
  | "restoreOrderItemRequests";

type OrderTypeKey = "Order" | "OrderItemAllocation" | "OrderItemRequest";

export const orderQueryResolvers = {
  orders: ordersResolver,
  order: orderResolver,
  orderTemplatePreview: orderTemplatePreviewResolver,
} satisfies Pick<QueryResolvers, OrderQueryKey>;

export const orderMutationResolvers = {
  createOrder: createOrderResolver,
  updateOrder: updateOrderResolver,
  deleteOrder: deleteOrderResolver,
  sendOrder: sendOrderResolver,
  approveOrder: approveOrderResolver,
  declineOrder: declineOrderResolver,
  requestOrderChanges: requestOrderChangesResolver,
  reopenOrder: reopenOrderResolver,
  closeOrder: closeOrderResolver,
  regenerateOrderAccessKey: regenerateOrderAccessKeyResolver,
  revokeOrderPortal: revokeOrderPortalResolver,
  revealOrderPortalLink: revealOrderPortalLinkResolver,
  resendOrderInvite: resendOrderInviteResolver,
  approveOrderItemRequests: approveOrderItemRequestsResolver,
  declineOrderItemRequests: declineOrderItemRequestsResolver,
  revokeOrderItemRequests: revokeOrderItemRequestsResolver,
  restoreOrderItemRequests: restoreOrderItemRequestsResolver,
} satisfies Pick<MutationResolvers, OrderMutationKey>;

export const orderTypeResolvers = {
  Order: orderFieldResolvers,
  OrderItemAllocation: orderItemAllocationFieldResolvers,
  OrderItemRequest: orderItemRequestFieldResolvers,
} satisfies Pick<Resolvers, OrderTypeKey>;
