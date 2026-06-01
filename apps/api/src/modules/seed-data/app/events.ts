import type {
  Event,
  EventDate,
  EventStatus,
  Repositories,
} from "@runsheet/database";
import { toSlugBase } from "@/modules/events/event/slug";
import {
  APP_SEED_EVENT_DATE_PLANS,
  APP_SEED_EVENTS,
  APP_SEED_TIMEZONE,
} from "./constants";
import {
  buildSeedDateRange,
  relativeSeedDate,
  type SeedDatePlan,
} from "./dates";

export type AppSeedEvents = {
  draft: Event;
  active: Event;
  archived: Event;
  singleDay: Event;
};

/** Seeds the app events and event dates. Safe to rerun. */
export const seedAppEvents = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    createdBy: string;
  },
): Promise<AppSeedEvents> => {
  const draft = await ensureEvent(repos, {
    workspaceId: args.workspaceId,
    name: APP_SEED_EVENTS.draft.name,
    status: APP_SEED_EVENTS.draft.status,
    timezone: APP_SEED_TIMEZONE,
    createdBy: args.createdBy,
  });

  const active = await ensureEvent(repos, {
    workspaceId: args.workspaceId,
    name: APP_SEED_EVENTS.active.name,
    status: APP_SEED_EVENTS.active.status,
    timezone: APP_SEED_TIMEZONE,
    createdBy: args.createdBy,
  });

  const archived = await ensureEvent(repos, {
    workspaceId: args.workspaceId,
    name: APP_SEED_EVENTS.archived.name,
    status: APP_SEED_EVENTS.archived.status,
    timezone: APP_SEED_TIMEZONE,
    createdBy: args.createdBy,
    archivedAt: relativeSeedDate(-30, 23, 30),
  });

  const singleDay = await ensureEvent(repos, {
    workspaceId: args.workspaceId,
    name: APP_SEED_EVENTS.singleDay.name,
    status: APP_SEED_EVENTS.singleDay.status,
    timezone: APP_SEED_TIMEZONE,
    createdBy: args.createdBy,
  });

  await seedDatePlan(repos, {
    workspaceId: args.workspaceId,
    eventId: active.id,
    createdBy: args.createdBy,
    plans: [
      APP_SEED_EVENT_DATE_PLANS.activeFestival.buildUp,
      APP_SEED_EVENT_DATE_PLANS.activeFestival.show,
      APP_SEED_EVENT_DATE_PLANS.activeFestival.buildOff,
    ],
  });

  await seedDatePlan(repos, {
    workspaceId: args.workspaceId,
    eventId: singleDay.id,
    createdBy: args.createdBy,
    plans: [APP_SEED_EVENT_DATE_PLANS.singleDayShow.show],
  });

  await seedDatePlan(repos, {
    workspaceId: args.workspaceId,
    eventId: archived.id,
    createdBy: args.createdBy,
    plans: [
      APP_SEED_EVENT_DATE_PLANS.archivedShow.loadIn,
      APP_SEED_EVENT_DATE_PLANS.archivedShow.show,
      APP_SEED_EVENT_DATE_PLANS.archivedShow.loadOut,
    ],
  });

  return { draft, active, archived, singleDay };
};

const seedDatePlan = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    eventId: string;
    createdBy: string;
    plans: ReadonlyArray<SeedDatePlan>;
  },
): Promise<void> => {
  for (const plan of args.plans) {
    const windows = buildSeedDateRange(plan);
    for (const window of windows) {
      await ensureEventDate(repos, {
        workspaceId: args.workspaceId,
        eventId: args.eventId,
        name: window.name,
        startsAt: window.startsAt,
        endsAt: window.endsAt,
        isShowDay: window.isShowDay,
        createdBy: args.createdBy,
      });
    }
  }
};

const ensureEvent = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    name: string;
    status: EventStatus;
    timezone: string;
    createdBy: string;
    archivedAt?: Date | null;
  },
): Promise<Event> => {
  const existing = await repos.events.findActiveByWorkspaceAndName({
    workspaceId: args.workspaceId,
    name: args.name,
  });
  if (existing) return existing;

  const created = await repos.events.create({
    workspaceId: args.workspaceId,
    name: args.name,
    slug: toSlugBase(args.name),
    timezone: args.timezone,
    status: args.status,
    createdBy: args.createdBy,
  });

  if (args.status === "archived" && args.archivedAt) {
    return repos.events.setStatus({
      id: created.id,
      status: "archived",
      archivedAt: args.archivedAt,
      updatedBy: args.createdBy,
    });
  }

  return created;
};

const ensureEventDate = async (
  repos: Repositories,
  args: {
    eventId: string;
    workspaceId: string;
    name: string;
    startsAt: Date;
    endsAt: Date;
    isShowDay: boolean;
    createdBy: string;
  },
): Promise<EventDate> => {
  const dates = await repos.eventDates.listForEvent(args.eventId);
  const existing = dates.find((date) => date.name === args.name);
  if (existing) return existing;

  return repos.eventDates.create({
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    name: args.name,
    startsAt: args.startsAt,
    endsAt: args.endsAt,
    isShowDay: args.isShowDay,
    createdBy: args.createdBy,
  });
};
