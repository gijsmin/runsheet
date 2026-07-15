import type { AssignedItemStatus, AttendeeStatus } from "../../index";
import type { SeedContext } from "./context";

/**
 * Seed-local activity emitter. Writes rows directly through
 * `repos.activityLog.insert` (the seeder lives in @runsheet/database and cannot
 * import the API's per-module recorders), replicating their canonical type /
 * targetType / metadata shapes and stamping `created_at` from the simulated
 * clock so the feed reads like backdated history. `actor_label` is left null —
 * the read side resolves the actor's name from `actorUserId`, matching the live
 * recorders.
 */

type EmitInput = {
  eventId?: string | null;
  type: string;
  targetType: string;
  targetId: string;
  summary?: string;
  metadata?: Record<string, unknown>;
  /** Use the system actor (e.g. billing) instead of the seed user. */
  system?: boolean;
  /** Defaults to the clock's current instant. */
  at?: Date | undefined;
};

const emit = (ctx: SeedContext, input: EmitInput): Promise<unknown> =>
  ctx.repos.activityLog.insert({
    workspaceId: ctx.workspaceId,
    eventId: input.eventId ?? null,
    actorType: input.system ? "system" : "user",
    actorUserId: input.system ? null : ctx.actor.userId,
    actorLabel: null,
    type: input.type,
    summary: input.summary ?? "",
    targetType: input.targetType,
    targetId: input.targetId,
    metadata: input.metadata ?? {},
    createdAt: input.at ?? ctx.clock.now(),
  });

const titleCasePlan = (key: string): string =>
  key.charAt(0).toUpperCase() + key.slice(1);

export const activity = {
  eventCreated: (ctx: SeedContext, a: { eventId: string; name: string }) =>
    emit(ctx, {
      eventId: a.eventId,
      type: "event.created",
      targetType: "event",
      targetId: a.eventId,
      summary: a.name,
    }),

  eventArchived: (
    ctx: SeedContext,
    a: { eventId: string; name: string; at?: Date },
  ) =>
    emit(ctx, {
      eventId: a.eventId,
      type: "event.archived",
      targetType: "event",
      targetId: a.eventId,
      summary: a.name,
      at: a.at,
    }),

  eventDateCreated: (
    ctx: SeedContext,
    a: {
      eventId: string;
      eventDateId: string;
      name: string;
      startsAt: Date;
      endsAt: Date;
      isShowDay: boolean;
    },
  ) =>
    emit(ctx, {
      eventId: a.eventId,
      type: "event.date_created",
      targetType: "event_date",
      targetId: a.eventDateId,
      summary: a.name,
      metadata: {
        starts_at: a.startsAt.toISOString(),
        ends_at: a.endsAt.toISOString(),
        name: a.name,
        is_show_day: a.isShowDay,
      },
    }),

  guestlistCreated: (
    ctx: SeedContext,
    a: { eventId: string; guestlistId: string; name: string },
  ) =>
    emit(ctx, {
      eventId: a.eventId,
      type: "guestlist.created",
      targetType: "guestlist",
      targetId: a.guestlistId,
      summary: a.name,
    }),

  customFieldCreated: (
    ctx: SeedContext,
    a: {
      eventId: string;
      guestlistId: string;
      customFieldId: string;
      label: string;
    },
  ) =>
    emit(ctx, {
      eventId: a.eventId,
      type: "custom_field.created",
      targetType: "custom_field",
      targetId: a.customFieldId,
      summary: a.label,
      metadata: { guestlist_id: a.guestlistId },
    }),

  itemCreated: (
    ctx: SeedContext,
    a: { eventId: string; itemId: string; name: string },
  ) =>
    emit(ctx, {
      eventId: a.eventId,
      type: "item.created",
      targetType: "item",
      targetId: a.itemId,
      summary: a.name,
    }),

  attendeeCreated: (
    ctx: SeedContext,
    a: { eventId: string; attendeeId: string; guestlistId: string; at?: Date },
  ) =>
    emit(ctx, {
      eventId: a.eventId,
      type: "attendee.created",
      targetType: "attendee",
      targetId: a.attendeeId,
      metadata: { guestlist_id: a.guestlistId },
      at: a.at,
    }),

  attendeeRemarkAdded: (
    ctx: SeedContext,
    a: { eventId: string; attendeeId: string; remarkId: string; at?: Date },
  ) =>
    emit(ctx, {
      eventId: a.eventId,
      type: "attendee.remark_added",
      targetType: "attendee",
      targetId: a.attendeeId,
      metadata: { remark_id: a.remarkId },
      at: a.at,
    }),

  attendeeRelatedAdded: (
    ctx: SeedContext,
    a: {
      eventId: string;
      attendeeId: string;
      relatedAttendeeId: string;
      at?: Date;
    },
  ) =>
    emit(ctx, {
      eventId: a.eventId,
      type: "attendee.related_added",
      targetType: "attendee",
      targetId: a.attendeeId,
      metadata: { related_attendee_id: a.relatedAttendeeId },
      at: a.at,
    }),

  attendeeStatusChanged: (
    ctx: SeedContext,
    a: {
      eventId: string;
      attendeeId: string;
      fromStatus: AttendeeStatus;
      toStatus: AttendeeStatus;
      at?: Date;
    },
  ) =>
    emit(ctx, {
      eventId: a.eventId,
      type:
        a.toStatus === "declined" ? "attendee.declined" : "attendee.approved",
      targetType: "attendee",
      targetId: a.attendeeId,
      metadata: { status: { from: a.fromStatus, to: a.toStatus } },
      at: a.at,
    }),

  attendeeDatesUpdated: (
    ctx: SeedContext,
    a: {
      eventId: string;
      attendeeId: string;
      eventDateIds: readonly string[];
      at?: Date;
    },
  ) =>
    emit(ctx, {
      eventId: a.eventId,
      type: "attendee.dates_updated",
      targetType: "attendee",
      targetId: a.attendeeId,
      metadata: { event_dates: { from: [], to: [...a.eventDateIds] } },
      at: a.at,
    }),

  checkInPerformed: (
    ctx: SeedContext,
    a: {
      eventId: string;
      attendeeId: string;
      checkInId: string;
      eventDateId: string | null;
      at?: Date;
    },
  ) =>
    emit(ctx, {
      eventId: a.eventId,
      type: "checkin.performed",
      targetType: "attendee",
      targetId: a.attendeeId,
      metadata: { check_in_id: a.checkInId, event_date_id: a.eventDateId },
      at: a.at,
    }),

  assignedItem: (
    ctx: SeedContext,
    a: {
      eventId: string;
      attendeeId: string;
      assignedItemId: string;
      itemId: string;
      itemName: string;
      eventDateId: string | null;
      groupId: string;
      type:
        | "assigned_item.created"
        | "assigned_item.approved"
        | "assigned_item.declined"
        | "assigned_item.revoked"
        | "assigned_item.restored";
      status?: AssignedItemStatus;
      at?: Date;
    },
  ) =>
    emit(ctx, {
      eventId: a.eventId,
      type: a.type,
      targetType: "attendee",
      targetId: a.attendeeId,
      metadata: {
        assigned_item_id: a.assignedItemId,
        item_id: a.itemId,
        item_name: a.itemName,
        event_date_id: a.eventDateId,
        event_date_label: null,
        group_id: a.groupId,
        ...(a.status !== undefined ? { status: a.status } : {}),
      },
      at: a.at,
    }),

  memberInvited: (
    ctx: SeedContext,
    a: {
      invitationId: string;
      email: string;
      roleId: string;
      expiresAt: Date;
      at?: Date;
    },
  ) =>
    emit(ctx, {
      type: "workspace.member_invited",
      targetType: "workspace_invitation",
      targetId: a.invitationId,
      metadata: {
        email: a.email,
        role_id: a.roleId,
        expires_at: a.expiresAt.toISOString(),
      },
      at: a.at,
    }),

  planChanged: (
    ctx: SeedContext,
    a: {
      fromPlanKey: string;
      toPlanKey: string;
      fromInterval: string | null;
      toInterval: string | null;
      effectiveAt: Date;
      at?: Date;
    },
  ) =>
    emit(ctx, {
      system: true,
      type: "billing.plan_changed",
      targetType: "workspace",
      targetId: ctx.workspaceId,
      summary: `Plan changed: ${titleCasePlan(a.fromPlanKey)} to ${titleCasePlan(a.toPlanKey)}`,
      metadata: {
        from_plan_key: a.fromPlanKey,
        to_plan_key: a.toPlanKey,
        from_interval: a.fromInterval,
        to_interval: a.toInterval,
        effective_at: a.effectiveAt.toISOString(),
      },
      at: a.at,
    }),
};
