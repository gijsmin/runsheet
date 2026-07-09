import type { MutationResolvers } from "@generated/resolvers";
import {
  createOrderInputSchema,
  formatOrderDisplayCode,
} from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import {
  assertPlanLimitAllowed,
  canCreatePartnerOrder,
  recomputeOverLimit,
} from "@/modules/billing/entitlements";
import {
  assertEventEditable,
  assertEventExists,
} from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordOrderActivity } from "../activity";
import { toOrderParent } from "../mapper";

export const createOrderResolver: NonNullable<
  MutationResolvers["createOrder"]
> = async (_parent, { eventId, input }, ctx) => {
  requireAuth(ctx);
  const event = await ctx.repos.events.findById(eventId);
  assertEventExists(event);

  const access = await requireEventPermission(ctx, {
    workspaceId: event.workspaceId,
    eventId,
    requiredKey: "order.create",
  });
  assertEventEditable(event);

  const parsed = parseInput(createOrderInputSchema, input);

  const partner = await ctx.repos.partners.findById(parsed.partnerId);
  if (
    !partner ||
    partner.deletedAt !== null ||
    partner.workspaceId !== event.workspaceId
  ) {
    throw new ApiError("NOT_FOUND", "Partner not found");
  }
  if (partner.status !== "active") {
    throw new ApiError("INVALID_INPUT", "Partner is archived");
  }

  const created = await ctx.db.transaction(async ({ repos }) => {
    await repos.orders.lockEventOrders(eventId);
    assertPlanLimitAllowed(await canCreatePartnerOrder(repos, eventId), {
      workspaceId: event.workspaceId,
    });

    const displayNumber = await repos.orders.nextDisplayNumberForEvent(eventId);
    const row = await repos.orders.create({
      workspaceId: event.workspaceId,
      eventId,
      partnerId: partner.id,
      displayNumber,
      ...(parsed.approvalMode !== undefined
        ? { approvalMode: parsed.approvalMode }
        : {}),
      ...(parsed.deadlineAt !== undefined
        ? { deadlineAt: parsed.deadlineAt }
        : {}),
      ...(parsed.maxAttendees !== undefined
        ? { maxAttendees: parsed.maxAttendees }
        : {}),
      ...(parsed.allowEditsAfterSubmit !== undefined
        ? { allowEditsAfterSubmit: parsed.allowEditsAfterSubmit }
        : {}),
      ...(parsed.instructions !== undefined
        ? { instructions: parsed.instructions }
        : {}),
      createdBy: access.membership.userId,
      updatedBy: access.membership.userId,
    });
    await recordOrderActivity(repos, {
      workspaceId: event.workspaceId,
      eventId,
      actorUserId: access.membership.userId,
      orderId: row.id,
      orderDisplayCode: formatOrderDisplayCode(row.displayNumber),
      type: "order.created",
      metadata: { partner_id: partner.id },
    });
    await recomputeOverLimit(repos, event.workspaceId);
    return row;
  });

  return toOrderParent(created);
};
