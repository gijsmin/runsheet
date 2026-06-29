import { get as httpGet, type IncomingMessage } from "node:http";
import { seedSystemData } from "@runsheet/database/seed/system";
import {
  buildRealtimeEvent,
  type RealtimeEvent,
  workspaceRealtimeChannel,
} from "@runsheet/pubsub";
import { describeWithTestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
  createGraphQLWorkspace,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { beforeEach, expect, it } from "vitest";
import { realtime } from "@/lib/realtime";

const EVENT_ID = "c9bf9e57-1685-4c89-bafb-ff5af830be8a";
const ATTENDEE_ID = "9b2e5f7a-0c1d-4e3a-8b6c-1a2b3c4d5e6f";

type SseStream = {
  waitForReady: () => Promise<void>;
  collectEvents: (timeoutMs: number) => Promise<RealtimeEvent[]>;
  close: () => void;
};

// Opens a real SSE connection (app.inject cannot stream a hijacked response).
const openSse = (url: string, cookie: string): Promise<SseStream> =>
  new Promise((resolve, reject) => {
    const req = httpGet(
      url,
      { headers: { cookie } },
      (res: IncomingMessage) => {
        let buffer = "";
        const events: RealtimeEvent[] = [];
        res.setEncoding("utf8");
        res.on("data", (chunk: string) => {
          buffer += chunk;
          for (const line of chunk.split("\n")) {
            if (line.startsWith("data: ")) {
              events.push(JSON.parse(line.slice("data: ".length)));
            }
          }
        });
        resolve({
          waitForReady: () =>
            poll(
              () => buffer.includes(": ready"),
              2000,
              "SSE never became ready",
            ),
          collectEvents: async (timeoutMs) => {
            await wait(timeoutMs);
            return events;
          },
          close: () => {
            req.destroy();
            res.destroy();
          },
        });
      },
    );
    req.on("error", reject);
  });

const wait = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

const poll = async (
  predicate: () => boolean,
  timeoutMs: number,
  message: string,
): Promise<void> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (predicate()) return;
    await wait(20);
  }
  throw new Error(message);
};

describeWithTestApp("realtime SSE route", (getTestApp) => {
  beforeEach(async () => {
    const testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("returns 401 without authentication (fail-closed)", async () => {
    const res = await getTestApp().app.inject({
      method: "GET",
      url: "/realtime/sse",
    });

    expect(res.statusCode).toBe(401);
  });

  it("streams the caller's workspace events but never another workspace's", async () => {
    const testApp = getTestApp();
    const { auth } = await registerGraphQLUser(testApp.app);
    const workspaceA = await createGraphQLWorkspace(testApp.app, auth, "A");
    // Workspace B is owned by a different user, so the caller is NOT a member.
    const other = await registerGraphQLUser(testApp.app);
    const workspaceB = await createGraphQLWorkspace(
      testApp.app,
      other.auth,
      "B",
    );

    await testApp.app.listen({ host: "127.0.0.1", port: 0 });
    const address = testApp.app.server.address();
    const port = typeof address === "object" && address ? address.port : 0;

    const sse = await openSse(
      `http://127.0.0.1:${port}/realtime/sse`,
      auth.cookie,
    );
    try {
      await sse.waitForReady();

      const eventA = buildRealtimeEvent({
        type: "attendee.updated",
        workspaceId: workspaceA,
        eventId: EVENT_ID,
        attendeeId: ATTENDEE_ID,
      });
      const eventB = buildRealtimeEvent({
        type: "attendee.updated",
        workspaceId: workspaceB,
        eventId: EVENT_ID,
        attendeeId: ATTENDEE_ID,
      });
      // Publish B first so a leak would arrive before A's event.
      await realtime.publishRealtime(
        workspaceRealtimeChannel(workspaceB),
        eventB,
      );
      await realtime.publishRealtime(
        workspaceRealtimeChannel(workspaceA),
        eventA,
      );

      const received = await sse.collectEvents(300);
      const ids = received.map((event) => event.id);
      expect(ids).toContain(eventA.id);
      expect(ids).not.toContain(eventB.id);
    } finally {
      sse.close();
    }
  });
});
