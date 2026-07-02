import { randomUUID } from "node:crypto";
import { getTestDatabaseUrl, runTestMigrations } from "@test/helpers/db";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { buildApp } from "@/app/build-app";
import { BRIEFING_RESOLVE_PATH } from "./constants";

// Each bucket is exercised by cold-importing `@/app/build-app` with the relevant
// cap mocked down to 1, booting a fresh Fastify instance (so the in-memory
// counters start empty), and injecting twice: the first request passes, the
// second trips the bucket. This mirrors `@/app/rate-limit.test.ts` and verifies
// the three buckets the resolve route wires (spec 0037, task 03) actually
// enforce — coverage the resolve integration suite otherwise lacks.

const RATE_LIMIT_TEST_TIMEOUT_MS = 30_000;

type BuiltApp = Awaited<ReturnType<typeof buildApp>>;

const resolve = (app: BuiltApp, body: unknown) =>
  app.inject({
    method: "POST",
    url: BRIEFING_RESOLVE_PATH,
    headers: { "content-type": "application/json" },
    payload: JSON.stringify(body),
  });

const expectRateLimited = (res: Awaited<ReturnType<typeof resolve>>): void => {
  expect(res.statusCode).toBe(429);
  expect(res.json()).toEqual({ code: "RATE_LIMITED" });
};

describe.skipIf(!getTestDatabaseUrl())("briefing resolve rate limiting", () => {
  beforeAll(async () => {
    const url = getTestDatabaseUrl();
    if (url) await runTestMigrations(url);
    vi.setConfig({ testTimeout: RATE_LIMIT_TEST_TIMEOUT_MS });
  });

  afterEach(() => {
    vi.doUnmock("@/modules/briefing/constants");
    vi.resetModules();
  });

  // Cold-import build-app (+ DB/auth deps from the same fresh module graph so
  // drizzle table identities match the app's repos) with the given constant
  // overrides applied.
  const bootApp = async (overrides: Record<string, number>) => {
    vi.resetModules();
    vi.doMock("@/modules/briefing/constants", async (importOriginal) => ({
      ...(await importOriginal<typeof import("./constants")>()),
      ...overrides,
    }));
    const { createAppContext } = await import("@/app/app-context");
    const { buildApp } = await import("@/app/build-app");
    const ctx = createAppContext();
    const app = await buildApp(ctx);
    return { ctx, app };
  };

  it(
    "limits resolve requests per IP",
    async () => {
      const { ctx, app } = await bootApp({
        BRIEFING_IP_RATE_LIMIT_PER_MINUTE: 1,
      });
      try {
        const first = await resolve(app, {});
        expect(first.statusCode).not.toBe(429);

        const second = await resolve(app, {});
        expectRateLimited(second);
      } finally {
        await app.close();
        await ctx.db.closeDb();
      }
    },
    RATE_LIMIT_TEST_TIMEOUT_MS,
  );

  it(
    "limits invalid-key attempts per IP (the enumeration brake)",
    async () => {
      const { ctx, app } = await bootApp({
        BRIEFING_INVALID_KEY_ATTEMPTS_PER_IP_PER_HOUR: 1,
      });
      try {
        // A malformed key short-circuits to `invalid_key` (no DB lookup) and
        // counts toward the invalid-key bucket.
        const first = await resolve(app, { key: "short" });
        expect(first.statusCode).not.toBe(429);
        expect(first.json()).toEqual({ state: "unavailable" });

        const second = await resolve(app, { key: "short" });
        expectRateLimited(second);
      } finally {
        await app.close();
        await ctx.db.closeDb();
      }
    },
    RATE_LIMIT_TEST_TIMEOUT_MS,
  );

  it(
    "counts a missing/malformed body key toward the invalid-key bucket",
    async () => {
      // Regression guard: a request with no `key` in the body must still count
      // toward (and be capped by) the invalid-key bucket, not bypass it.
      const { ctx, app } = await bootApp({
        BRIEFING_INVALID_KEY_ATTEMPTS_PER_IP_PER_HOUR: 1,
      });
      try {
        const first = await resolve(app, {});
        expect(first.statusCode).not.toBe(429);
        expect(first.json()).toEqual({ state: "unavailable" });

        const second = await resolve(app, {});
        expectRateLimited(second);
      } finally {
        await app.close();
        await ctx.db.closeDb();
      }
    },
    RATE_LIMIT_TEST_TIMEOUT_MS,
  );

  it(
    "limits per resolved attendee (a valid request under the cap still resolves)",
    async () => {
      const { ctx, app } = await bootApp({
        BRIEFING_ATTENDEE_RATE_LIMIT_PER_MINUTE: 1,
      });
      try {
        const accessKey = await seedLiveAttendee(ctx);

        const first = await resolve(app, { key: accessKey });
        expect(first.statusCode).toBe(200);
        expect(first.json().state).toBe("ok");

        const second = await resolve(app, { key: accessKey });
        expectRateLimited(second);
      } finally {
        await app.close();
        await ctx.db.closeDb();
      }
    },
    RATE_LIMIT_TEST_TIMEOUT_MS,
  );
});

const one = <T>(rows: T[], what: string): T => {
  const [row] = rows;
  if (!row) throw new Error(`seed ${what} failed`);
  return row;
};

/**
 * Seeds a single Approved attendee whose guestlist has a published briefing
 * template, and returns its access key. Imports the DB/auth modules from the
 * cold-imported graph (post-mock) so the table objects match `ctx`'s repos.
 */
const seedLiveAttendee = async (
  ctx: Awaited<ReturnType<typeof import("@/app/app-context").createAppContext>>,
): Promise<string> => {
  const {
    events,
    guestlists,
    templateAssignments,
    templates,
    users,
    workspaces,
  } = await import("@runsheet/database");
  const { seedSystemData } = await import("@runsheet/database/seed/system");
  const { generateAccessKey } = await import("@runsheet/auth/access-key");
  const { createDefaultDocument } = await import("@runsheet/validation");
  const { truncateAll } = await import("@test/helpers/db");

  const db = ctx.db.getDb();
  await truncateAll(db);
  await seedSystemData(db);

  const user = one(
    await db
      .insert(users)
      .values({ email: `u-${randomUUID()}@example.com` })
      .returning(),
    "user",
  );
  const workspace = one(
    await db
      .insert(workspaces)
      .values({ name: "Acme", slug: `acme-${randomUUID()}` })
      .returning(),
    "workspace",
  );
  const event = one(
    await db
      .insert(events)
      .values({
        workspaceId: workspace.id,
        name: "Launch",
        slug: `launch-${randomUUID()}`,
        timezone: "UTC",
        status: "active",
        createdBy: user.id,
        updatedBy: user.id,
      })
      .returning(),
    "event",
  );
  const template = one(
    await db
      .insert(templates)
      .values({
        workspaceId: workspace.id,
        eventId: event.id,
        type: "briefing_page",
        name: "Briefing",
        // The type's default document, so render-time validation (which now
        // enforces the required event_header/attendee_details blocks) passes.
        content: createDefaultDocument("briefing_page"),
        status: "active",
      })
      .returning(),
    "template",
  );
  const guestlist = one(
    await db
      .insert(guestlists)
      .values({
        workspaceId: workspace.id,
        eventId: event.id,
        name: "Crew",
        slug: `crew-${randomUUID()}`,
        codePrefix: "CRW",
        sortOrder: 0,
      })
      .returning(),
    "guestlist",
  );
  await db.insert(templateAssignments).values({
    workspaceId: workspace.id,
    eventId: event.id,
    templateType: "briefing_page",
    guestlistId: guestlist.id,
    mode: "use_template",
    templateId: template.id,
  });
  const attendee = await ctx.repos.attendees.create({
    workspaceId: workspace.id,
    eventId: event.id,
    guestlistId: guestlist.id,
    displayNumber: 1,
    name: "Ada Lovelace",
    status: "approved",
  });
  const accessKey = generateAccessKey();
  await ctx.repos.attendees.setAccessKey({ id: attendee.id, accessKey });
  return accessKey;
};
