import type { OrderContact, OrderRow } from "@runsheet/database";
import type {
  OrderApprovalMode as GqlOrderApprovalMode,
  OrderStatus as GqlOrderStatus,
} from "@generated/resolvers";
import { formatOrderDisplayCode } from "@runsheet/validation";
import {
  toGqlOrderApprovalMode,
  toGqlOrderStatus,
} from "./helpers/graphql-enums";

/**
 * GraphQL parent for `Order`. Built from the repo read shape, which already
 * excludes `access_key` — the bearer secret can never reach a resolver parent.
 */
export type OrderParent = {
  id: string;
  workspaceId: string;
  eventId: string;
  partnerId: string;
  displayNumber: number;
  displayCode: string;
  status: GqlOrderStatus;
  storedStatus: OrderRow["status"];
  approvalMode: GqlOrderApprovalMode;
  deadlineAt: Date | null;
  maxAttendees: number | null;
  allowEditsAfterSubmit: boolean;
  instructions: string | null;
  portalTemplateId: string | null;
  portalActive: boolean;
  portalLastOpenedAt: Date | null;
  submittedAt: Date | null;
  approvedAt: Date | null;
  declinedAt: Date | null;
  closedAt: Date | null;
  changesRequestedMessage: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export const toOrderParent = (row: OrderRow): OrderParent => ({
  id: row.id,
  workspaceId: row.workspaceId,
  eventId: row.eventId,
  partnerId: row.partnerId,
  displayNumber: row.displayNumber,
  displayCode: formatOrderDisplayCode(row.displayNumber),
  status: toGqlOrderStatus(row.status),
  storedStatus: row.status,
  approvalMode: toGqlOrderApprovalMode(row.approvalMode),
  deadlineAt: row.deadlineAt,
  maxAttendees: row.maxAttendees,
  allowEditsAfterSubmit: row.allowEditsAfterSubmit,
  instructions: row.instructions,
  portalTemplateId: row.portalTemplateId,
  portalActive: row.portalActive,
  portalLastOpenedAt: row.portalLastOpenedAt,
  submittedAt: row.submittedAt,
  approvedAt: row.approvedAt,
  declinedAt: row.declinedAt,
  closedAt: row.closedAt,
  changesRequestedMessage: row.changesRequestedMessage,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

export type OrderContactParent = {
  id: string;
  partnerContactId: string;
  recipientName: string;
  recipientEmail: string | null;
  isPrimary: boolean;
  inviteSentAt: Date | null;
};

export const toOrderContactParent = (
  row: OrderContact,
): OrderContactParent => ({
  id: row.id,
  partnerContactId: row.partnerContactId,
  recipientName: row.recipientName,
  recipientEmail: row.recipientEmail,
  isPrimary: row.isPrimary,
  inviteSentAt: row.inviteSentAt,
});
