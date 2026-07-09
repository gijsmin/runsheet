import type { MutationResolvers } from "@generated/resolvers";
import type {
  OrderItemAllocation,
  Repositories,
  UpdateOrderInput as RepoOrderPatch,
} from "@runsheet/database";
import {
  formatOrderDisplayCode,
  isAllocationScopeCompatible,
  type OrderItemAllocationInput,
  updateOrderInputSchema,
} from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { recordOrderActivity } from "../activity";
import {
  allocationCellKey,
  buildAllocationUsage,
  getAttendeeUsage,
} from "../helpers/allocation";
import { requireOrderForMutation } from "../helpers/references";
import { assertSelectableOrderTemplate } from "../helpers/template-selection";
import { toOrderParent } from "../mapper";

export const updateOrderResolver: NonNullable<
  MutationResolvers["updateOrder"]
> = async (_parent, { orderId, input }, ctx) => {
  const { order, actorUserId } = await requireOrderForMutation(ctx, {
    orderId,
    requiredKey: "order.update",
  });
  if (order.status === "closed") {
    throw new ApiError("INVALID_INPUT", "Closed orders cannot be edited");
  }

  const parsed = parseInput(updateOrderInputSchema, input);

  if (
    parsed.portalTemplateId !== undefined &&
    parsed.portalTemplateId !== null
  ) {
    await assertSelectableOrderTemplate(ctx.repos, {
      templateId: parsed.portalTemplateId,
      eventId: order.eventId,
    });
  }

  const displayCode = formatOrderDisplayCode(order.displayNumber);
  const updated = await ctx.db.transaction(async ({ repos }) => {
    const patch: RepoOrderPatch = { updatedBy: actorUserId };

    if (
      parsed.maxAttendees !== undefined &&
      parsed.maxAttendees !== order.maxAttendees
    ) {
      if (parsed.maxAttendees !== null) {
        const usage = await getAttendeeUsage(repos, order.id);
        if (parsed.maxAttendees < usage) {
          throw new ApiError(
            "INVALID_INPUT",
            `Attendee limit cannot be reduced below the ${usage} attendees currently on this order`,
          );
        }
      }
      patch.maxAttendees = parsed.maxAttendees;
    }
    if (parsed.approvalMode !== undefined) {
      patch.approvalMode = parsed.approvalMode;
    }
    if (parsed.deadlineAt !== undefined) patch.deadlineAt = parsed.deadlineAt;
    if (parsed.allowEditsAfterSubmit !== undefined) {
      patch.allowEditsAfterSubmit = parsed.allowEditsAfterSubmit;
    }
    if (parsed.instructions !== undefined) {
      patch.instructions = parsed.instructions;
    }
    if (parsed.portalTemplateId !== undefined) {
      patch.portalTemplateId = parsed.portalTemplateId;
    }

    if (parsed.guestlistIds !== undefined) {
      await applyGuestlistDiff(repos, {
        order,
        guestlistIds: parsed.guestlistIds,
      });
    }
    let allocationDelta: AllocationDelta | null = null;
    if (parsed.allocations !== undefined) {
      // Allocation-affecting: serialize with review reactivations and the
      // 0033 reconcile/submit paths so counting never races (spec 0032).
      await repos.orders.lockOrderAllocations(order.id);
      allocationDelta = await applyAllocationDiff(repos, {
        order,
        allocations: parsed.allocations,
      });
    }
    let contactsDelta: { added: string[]; removed: string[] } | null = null;
    if (parsed.partnerContactIds !== undefined) {
      contactsDelta = await applyContactDiff(repos, {
        order,
        partnerContactIds: parsed.partnerContactIds,
      });
    }

    const row = await repos.orders.update(order.id, patch);

    const base = {
      workspaceId: order.workspaceId,
      eventId: order.eventId,
      actorUserId,
      orderId: order.id,
      orderDisplayCode: displayCode,
    } as const;

    if (
      patch.deadlineAt !== undefined &&
      (patch.deadlineAt?.getTime() ?? null) !==
        (order.deadlineAt?.getTime() ?? null)
    ) {
      await recordOrderActivity(repos, {
        ...base,
        type: "order.deadline_changed",
        metadata: {
          deadline_at: { from: order.deadlineAt, to: patch.deadlineAt },
        },
      });
    }
    if (
      patch.approvalMode !== undefined &&
      patch.approvalMode !== order.approvalMode
    ) {
      await recordOrderActivity(repos, {
        ...base,
        type: "order.approval_mode_changed",
        metadata: {
          approval_mode: { from: order.approvalMode, to: patch.approvalMode },
        },
      });
    }
    if (
      patch.maxAttendees !== undefined &&
      patch.maxAttendees !== order.maxAttendees
    ) {
      await recordOrderActivity(repos, {
        ...base,
        type: "order.attendee_allocation_changed",
        metadata: {
          max_attendees: { from: order.maxAttendees, to: patch.maxAttendees },
        },
      });
    }
    if (allocationDelta && !isEmptyAllocationDelta(allocationDelta)) {
      await recordOrderActivity(repos, {
        ...base,
        type: "order.item_allocation_changed",
        metadata: { ...allocationDelta },
      });
    }

    const updatedFields: Record<string, unknown> = {};
    if (
      patch.instructions !== undefined &&
      patch.instructions !== order.instructions
    ) {
      updatedFields.instructions = { changed: true };
    }
    if (
      patch.allowEditsAfterSubmit !== undefined &&
      patch.allowEditsAfterSubmit !== order.allowEditsAfterSubmit
    ) {
      updatedFields.allow_edits_after_submit = {
        from: order.allowEditsAfterSubmit,
        to: patch.allowEditsAfterSubmit,
      };
    }
    if (
      patch.portalTemplateId !== undefined &&
      patch.portalTemplateId !== order.portalTemplateId
    ) {
      updatedFields.portal_template_id = {
        from: order.portalTemplateId,
        to: patch.portalTemplateId,
      };
    }
    if (parsed.guestlistIds !== undefined) {
      updatedFields.guestlist_ids = { changed: true };
    }
    if (contactsDelta) updatedFields.contacts = contactsDelta;
    if (Object.keys(updatedFields).length > 0) {
      await recordOrderActivity(repos, {
        ...base,
        type: "order.updated",
        metadata: updatedFields,
      });
    }

    return row;
  });

  return toOrderParent(updated);
};

const applyGuestlistDiff = async (
  repos: Repositories,
  args: {
    order: { id: string; workspaceId: string; eventId: string };
    guestlistIds: readonly string[];
  },
): Promise<void> => {
  const guestlists = await repos.guestlists.findByIds({
    ids: args.guestlistIds,
  });
  const byId = new Map(guestlists.map((row) => [row.id, row]));
  for (const id of args.guestlistIds) {
    const guestlist = byId.get(id);
    if (
      !guestlist ||
      guestlist.deletedAt !== null ||
      guestlist.eventId !== args.order.eventId
    ) {
      throw new ApiError("NOT_FOUND", "Guestlist not found");
    }
  }

  const existing = await repos.orderGuestlistAccess.listForOrder(args.order.id);
  const desired = new Set(args.guestlistIds);
  for (const row of existing) {
    if (!desired.has(row.guestlistId)) {
      await repos.orderGuestlistAccess.deleteByOrderAndGuestlist({
        orderId: args.order.id,
        guestlistId: row.guestlistId,
      });
    }
  }
  const current = new Set(existing.map((row) => row.guestlistId));
  for (const id of args.guestlistIds) {
    if (!current.has(id)) {
      await repos.orderGuestlistAccess.create({
        workspaceId: args.order.workspaceId,
        eventId: args.order.eventId,
        orderId: args.order.id,
        guestlistId: id,
      });
    }
  }
};

type AllocationDelta = {
  added: Array<Record<string, unknown>>;
  removed: Array<Record<string, unknown>>;
  changed: Array<Record<string, unknown>>;
};

const isEmptyAllocationDelta = (delta: AllocationDelta): boolean =>
  delta.added.length === 0 &&
  delta.removed.length === 0 &&
  delta.changed.length === 0;

const describeSlot = (slot: {
  itemId: string;
  eventDateId: string | null;
  scope: string;
  limit: number;
}): Record<string, unknown> => ({
  item_id: slot.itemId,
  event_date_id: slot.eventDateId,
  scope: slot.scope,
  limit: slot.limit,
});

const applyAllocationDiff = async (
  repos: Repositories,
  args: {
    order: { id: string; workspaceId: string; eventId: string };
    allocations: readonly OrderItemAllocationInput[];
  },
): Promise<AllocationDelta> => {
  const itemIds = [...new Set(args.allocations.map((a) => a.itemId))];
  const items = await repos.items.findByIds({ ids: itemIds });
  const itemsById = new Map(items.map((row) => [row.id, row]));
  const dateIds = [
    ...new Set(
      args.allocations.flatMap((a) => (a.eventDateId ? [a.eventDateId] : [])),
    ),
  ];
  const dates = await repos.eventDates.findByIds({ ids: dateIds });
  const datesById = new Map(dates.map((row) => [row.id, row]));

  for (const allocation of args.allocations) {
    const item = itemsById.get(allocation.itemId);
    if (
      !item ||
      item.deletedAt !== null ||
      item.eventId !== args.order.eventId
    ) {
      throw new ApiError("NOT_FOUND", "Item not found");
    }
    if (!isAllocationScopeCompatible(allocation.scope, item.assignmentScope)) {
      throw new ApiError(
        "INVALID_INPUT",
        `${item.name} cannot be allocated with the ${allocation.scope} scope`,
        { path: ["allocations"] },
      );
    }
    if (allocation.eventDateId) {
      const date = datesById.get(allocation.eventDateId);
      if (!date || date.eventId !== args.order.eventId) {
        throw new ApiError("NOT_FOUND", "Event date not found");
      }
    }
  }

  const existing = await repos.orderItemAllocations.listForOrder(args.order.id);
  const usage = buildAllocationUsage(
    await repos.assignedItems.countCellsByOrderId(args.order.id),
  );
  const desiredByKey = new Map(
    args.allocations.map((allocation) => [
      allocationCellKey({
        itemId: allocation.itemId,
        eventDateId: allocation.eventDateId ?? null,
        scope: allocation.scope,
      }),
      allocation,
    ]),
  );
  const existingByKey = new Map<string, OrderItemAllocation>(
    existing.map((row) => [allocationCellKey(row), row]),
  );

  const assertNotBelowUsage = (key: string, nextLimit: number): void => {
    const used = usage.get(key)?.requested ?? 0;
    if (nextLimit < used) {
      throw new ApiError(
        "INVALID_INPUT",
        `Allocation cannot be reduced below the ${used} items currently requested or approved on this order`,
        { path: ["allocations"] },
      );
    }
  };

  const delta: AllocationDelta = { added: [], removed: [], changed: [] };

  for (const [key, row] of existingByKey) {
    if (!desiredByKey.has(key)) {
      assertNotBelowUsage(key, 0);
      await repos.orderItemAllocations.deleteById(row.id);
      delta.removed.push(describeSlot(row));
    }
  }
  for (const [key, allocation] of desiredByKey) {
    const row = existingByKey.get(key);
    if (!row) {
      assertNotBelowUsage(key, allocation.limit);
      const created = await repos.orderItemAllocations.create({
        workspaceId: args.order.workspaceId,
        eventId: args.order.eventId,
        orderId: args.order.id,
        itemId: allocation.itemId,
        eventDateId: allocation.eventDateId ?? null,
        scope: allocation.scope,
        limit: allocation.limit,
      });
      delta.added.push(describeSlot(created));
    } else if (row.limit !== allocation.limit) {
      assertNotBelowUsage(key, allocation.limit);
      await repos.orderItemAllocations.updateLimit({
        id: row.id,
        limit: allocation.limit,
      });
      delta.changed.push({
        ...describeSlot(row),
        limit: { from: row.limit, to: allocation.limit },
      });
    }
  }

  return delta;
};

const applyContactDiff = async (
  repos: Repositories,
  args: {
    order: {
      id: string;
      workspaceId: string;
      eventId: string;
      partnerId: string;
    };
    partnerContactIds: readonly string[];
  },
): Promise<{ added: string[]; removed: string[] }> => {
  const contacts = await repos.partnerContacts.findByIds({
    ids: args.partnerContactIds,
  });
  const byId = new Map(contacts.map((row) => [row.id, row]));
  for (const id of args.partnerContactIds) {
    const contact = byId.get(id);
    if (
      !contact ||
      contact.deletedAt !== null ||
      contact.partnerId !== args.order.partnerId
    ) {
      throw new ApiError("NOT_FOUND", "Partner contact not found");
    }
  }

  const existing = await repos.orderContacts.listForOrder(args.order.id);
  const desired = new Set(args.partnerContactIds);
  const removed: string[] = [];
  for (const row of existing) {
    if (!desired.has(row.partnerContactId)) {
      await repos.orderContacts.deleteByOrderAndPartnerContact({
        orderId: args.order.id,
        partnerContactId: row.partnerContactId,
      });
      removed.push(row.partnerContactId);
    }
  }
  const current = new Set(existing.map((row) => row.partnerContactId));
  const added: string[] = [];
  for (const id of args.partnerContactIds) {
    if (current.has(id)) continue;
    const contact = byId.get(id);
    if (!contact) continue;
    await repos.orderContacts.create({
      workspaceId: args.order.workspaceId,
      eventId: args.order.eventId,
      orderId: args.order.id,
      partnerContactId: contact.id,
      recipientName: [contact.firstName, contact.lastName]
        .filter(Boolean)
        .join(" "),
      recipientEmail: contact.email,
      isPrimary: contact.isPrimary,
    });
    added.push(id);
  }
  return { added, removed };
};
