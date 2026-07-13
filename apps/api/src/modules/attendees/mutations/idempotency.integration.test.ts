import { randomUUID } from "node:crypto";
import {
  activityLog,
  attendees,
  checkIns,
  mutationReceipts,
} from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import {
  type AttendeeFixture,
  seedAttendeeFixture,
} from "@test/helpers/attendee-seed";
import { truncateAll } from "@test/helpers/db";
import {
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  type GraphQLBody,
  postGraphQL,
} from "@test/helpers/graphql";
import { and, eq, isNull } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

/**
 * Client-operation-id idempotency + optimistic version guard coverage:
 * createAttendee replay (one row, same id back) vs payload-mismatch CONFLICT,
 * workspace-scoped operation ids, checkInAttendee replay (no duplicate row, no
 * already-checked-in CONFLICT) vs a genuine duplicate keeping the CONFLICT,
 * undoAttendeeCheckIn replay, and updateAttendee expectedVersion (stale →
 * CONFLICT with exposed details.currentVersion; correct → applies + bumps) and
 * replay (applied once). The harness runs isDev = false, so the currentVersion
 * assertion also proves `exposeDetails` survives production masking.
 */
const CREATE = /* GraphQL */ `
  mutation Create($eventId: ID!, $input: CreateAttendeeInput!) {
    createAttendee(eventId: $eventId, input: $input) { id name version }
  }
`;
const UPDATE = /* GraphQL */ `
  mutation Update($attendeeId: ID!, $input: UpdateAttendeeInput!) {
    updateAttendee(attendeeId: $attendeeId, input: $input) { id name version }
  }
`;
const CHECK_IN = /* GraphQL */ `
  mutation CheckIn($attendeeId: ID!, $input: CheckInAttendeeInput!) {
    checkInAttendee(attendeeId: $attendeeId, input: $input) {
      id
      version
      activeCheckIn { id }
    }
  }
`;
const UNDO = /* GraphQL */ `
  mutation Undo($attendeeId: ID!, $clientOperationId: String) {
    undoAttendeeCheckIn(attendeeId: $attendeeId, clientOperationId: $clientOperationId) {
      id
      version
      activeCheckIn { id }
    }
  }
`;

type AttendeeData = { id: string; name: string; version: number };
type CreateData = { createAttendee: AttendeeData };
type UpdateData = { updateAttendee: AttendeeData };
type CheckInData = {
  checkInAttendee: {
    id: string;
    version: number;
    activeCheckIn: { id: string } | null;
  };
};
type UndoData = {
  undoAttendeeCheckIn: {
    id: string;
    version: number;
    activeCheckIn: { id: string } | null;
  };
};

describeWithTestApp(
  "attendee mutation idempotency (resolver)",
  (getTestApp) => {
    let testApp: TestApp;
    let fixture: AttendeeFixture;

    beforeEach(async () => {
      testApp = getTestApp();
      await truncateAll(testApp.getDb());
      await seedSystemData(testApp.getDb());
      fixture = await seedAttendeeFixture(testApp);
    });

    const createInput = (
      name: string,
      clientOperationId?: string,
    ): Record<string, unknown> => ({
      guestlistId: fixture.crewGuestlist.id,
      name,
      customFieldValues: [
        { customFieldId: fixture.crewRequiredField.id, value: "B" },
      ],
      ...(clientOperationId === undefined ? {} : { clientOperationId }),
    });

    const create = (
      input: Record<string, unknown>,
      args?: { eventId?: string; auth?: Record<string, string> },
    ): Promise<GraphQLBody<CreateData>> =>
      postGraphQL<CreateData>({
        app: testApp.app,
        query: CREATE,
        variables: { eventId: args?.eventId ?? fixture.eventId, input },
        headers: args?.auth ?? fixture.owner.auth,
      });

    const createApproved = async (name: string): Promise<AttendeeData> => {
      const body = await create(createInput(name));
      expectNoGraphQLErrors(body);
      const created = body.data?.createAttendee;
      if (!created) throw new Error("createApproved: no attendee returned");
      return created;
    };

    const update = (
      attendeeId: string,
      input: Record<string, unknown>,
    ): Promise<GraphQLBody<UpdateData>> =>
      postGraphQL<UpdateData>({
        app: testApp.app,
        query: UPDATE,
        variables: { attendeeId, input },
        headers: fixture.owner.auth,
      });

    const checkIn = (
      attendeeId: string,
      input: Record<string, unknown> = {},
    ): Promise<GraphQLBody<CheckInData>> =>
      postGraphQL<CheckInData>({
        app: testApp.app,
        query: CHECK_IN,
        variables: { attendeeId, input },
        headers: fixture.owner.auth,
      });

    const undo = (attendeeId: string, clientOperationId?: string) =>
      postGraphQL<UndoData>({
        app: testApp.app,
        query: UNDO,
        variables: { attendeeId, clientOperationId },
        headers: fixture.owner.auth,
      });

    const eventAttendeeRows = (eventId = fixture.eventId) =>
      testApp
        .getDb()
        .select()
        .from(attendees)
        .where(eq(attendees.eventId, eventId));

    const activeCheckInRows = (attendeeId: string) =>
      testApp
        .getDb()
        .select()
        .from(checkIns)
        .where(
          and(eq(checkIns.attendeeId, attendeeId), isNull(checkIns.undoneAt)),
        );

    const receiptRows = (clientOperationId: string) =>
      testApp
        .getDb()
        .select()
        .from(mutationReceipts)
        .where(eq(mutationReceipts.clientOperationId, clientOperationId));

    const activityOfType = async (attendeeId: string, type: string) =>
      (
        await testApp
          .getDb()
          .select()
          .from(activityLog)
          .where(
            and(
              eq(activityLog.targetType, "attendee"),
              eq(activityLog.targetId, attendeeId),
            ),
          )
      ).filter((row) => row.type === type);

    it("createAttendee replays the same operation id + payload as one attendee", async () => {
      const operationId = randomUUID();
      const input = createInput("Replay Guest", operationId);

      const first = await create(input);
      expectNoGraphQLErrors(first);
      const second = await create(input);
      expectNoGraphQLErrors(second);

      expect(second.data?.createAttendee.id).toBe(
        first.data?.createAttendee.id,
      );
      const rows = await eventAttendeeRows();
      expect(rows.filter((row) => row.name === "Replay Guest")).toHaveLength(1);
      expect(await receiptRows(operationId)).toHaveLength(1);
    });

    it("createAttendee rejects reusing an operation id with a different payload", async () => {
      const operationId = randomUUID();
      const first = await create(createInput("Original", operationId));
      expectNoGraphQLErrors(first);

      const second = await create(createInput("Tampered", operationId));
      expectGraphQLErrorCode(second, "CONFLICT");
      expect(second.errors?.[0]?.message).toBe(
        "Operation id was reused with a different payload",
      );
      expect(second.errors?.[0]?.extensions?.details?.reason).toBe(
        "IDEMPOTENCY_PAYLOAD_MISMATCH",
      );
      const rows = await eventAttendeeRows();
      expect(rows.filter((row) => row.name === "Tampered")).toHaveLength(0);
    });

    it("scopes operation ids per workspace: the same id creates in two workspaces", async () => {
      const otherFixture = await seedAttendeeFixture(testApp);
      const operationId = randomUUID();

      const first = await create(createInput("WS One", operationId));
      expectNoGraphQLErrors(first);
      const second = await create(
        {
          guestlistId: otherFixture.crewGuestlist.id,
          name: "WS Two",
          customFieldValues: [
            { customFieldId: otherFixture.crewRequiredField.id, value: "B" },
          ],
          clientOperationId: operationId,
        },
        { eventId: otherFixture.eventId, auth: otherFixture.owner.auth },
      );
      expectNoGraphQLErrors(second);

      expect(second.data?.createAttendee.id).not.toBe(
        first.data?.createAttendee.id,
      );
      expect(await receiptRows(operationId)).toHaveLength(2);
    });

    it("checkInAttendee replays without a second check-in row or CONFLICT", async () => {
      const attendee = await createApproved("Check-in Replay");
      const operationId = randomUUID();

      const first = await checkIn(attendee.id, {
        clientOperationId: operationId,
      });
      expectNoGraphQLErrors(first);
      const second = await checkIn(attendee.id, {
        clientOperationId: operationId,
      });
      expectNoGraphQLErrors(second);

      expect(second.data?.checkInAttendee.id).toBe(attendee.id);
      expect(first.data?.checkInAttendee.version).toBe(attendee.version + 1);
      expect(second.data?.checkInAttendee.version).toBe(attendee.version + 1);
      expect(await activeCheckInRows(attendee.id)).toHaveLength(1);
      expect(
        await activityOfType(attendee.id, "checkin.performed"),
      ).toHaveLength(1);
    });

    it("keeps the already-checked-in CONFLICT for a different operation id", async () => {
      const attendee = await createApproved("Genuine Duplicate");
      const first = await checkIn(attendee.id, {
        clientOperationId: randomUUID(),
      });
      expectNoGraphQLErrors(first);

      const differentId = await checkIn(attendee.id, {
        clientOperationId: randomUUID(),
      });
      expectGraphQLErrorCode(differentId, "CONFLICT");
      expect(differentId.errors?.[0]?.extensions?.details?.reason).toBe(
        "ALREADY_CHECKED_IN",
      );
      const absentId = await checkIn(attendee.id);
      expectGraphQLErrorCode(absentId, "CONFLICT");
      expect(await activeCheckInRows(attendee.id)).toHaveLength(1);
    });

    it("undoAttendeeCheckIn replays cleanly with the same operation id", async () => {
      const attendee = await createApproved("Undo Replay");
      const checkedIn = await checkIn(attendee.id);
      expectNoGraphQLErrors(checkedIn);

      const operationId = randomUUID();
      const first = await undo(attendee.id, operationId);
      expectNoGraphQLErrors(first);
      const second = await undo(attendee.id, operationId);
      expectNoGraphQLErrors(second);

      expect(first.data?.undoAttendeeCheckIn.version).toBe(
        attendee.version + 2,
      );
      expect(second.data?.undoAttendeeCheckIn.version).toBe(
        attendee.version + 2,
      );
      expect(await activeCheckInRows(attendee.id)).toHaveLength(0);
      expect(await activityOfType(attendee.id, "checkin.undone")).toHaveLength(
        1,
      );
      expect(await receiptRows(operationId)).toHaveLength(1);
    });

    it("updateAttendee rejects a stale expectedVersion with the live currentVersion", async () => {
      const attendee = await createApproved("Version Guard");
      // Advance the live version past the client's snapshot.
      const bump = await update(attendee.id, { name: "Renamed Elsewhere" });
      expectNoGraphQLErrors(bump);
      const liveVersion = bump.data?.updateAttendee.version;
      expect(liveVersion).toBe(attendee.version + 1);

      const stale = await update(attendee.id, {
        name: "Stale Write",
        expectedVersion: attendee.version,
      });
      expectGraphQLErrorCode(stale, "CONFLICT");
      expect(stale.errors?.[0]?.message).toBe("Attendee was changed elsewhere");
      expect(stale.errors?.[0]?.extensions?.details?.currentVersion).toBe(
        liveVersion,
      );
      expect(stale.errors?.[0]?.extensions?.details?.reason).toBe(
        "ATTENDEE_VERSION_MISMATCH",
      );

      const [row] = await eventAttendeeRows().then((rows) =>
        rows.filter((candidate) => candidate.id === attendee.id),
      );
      expect(row?.name).toBe("Renamed Elsewhere");
    });

    it("updateAttendee applies with the correct expectedVersion and bumps it", async () => {
      const attendee = await createApproved("Version Match");
      const body = await update(attendee.id, {
        name: "Version Matched",
        expectedVersion: attendee.version,
      });
      expectNoGraphQLErrors(body);
      expect(body.data?.updateAttendee.name).toBe("Version Matched");
      expect(body.data?.updateAttendee.version).toBe(attendee.version + 1);
    });

    it("returns the committed version after a child-only update", async () => {
      const attendee = await createApproved("Child Version");
      const body = await update(attendee.id, {
        customFieldValues: [
          { customFieldId: fixture.crewRequiredField.id, value: "A" },
        ],
        expectedVersion: attendee.version,
      });
      expectNoGraphQLErrors(body);
      expect(body.data?.updateAttendee.version).toBe(attendee.version + 1);
    });

    it("serializes concurrent updates against one expected version", async () => {
      const attendee = await createApproved("Concurrent Update");
      const results = await Promise.all([
        update(attendee.id, {
          name: "First contender",
          expectedVersion: attendee.version,
        }),
        update(attendee.id, {
          name: "Second contender",
          expectedVersion: attendee.version,
        }),
      ]);

      const successes = results.filter((result) => !result.errors);
      const conflicts = results.filter(
        (result) => result.errors?.[0]?.extensions?.code === "CONFLICT",
      );
      expect(successes).toHaveLength(1);
      expect(conflicts).toHaveLength(1);
      expect(conflicts[0]?.errors?.[0]?.extensions?.details?.reason).toBe(
        "ATTENDEE_VERSION_MISMATCH",
      );
      expect(
        conflicts[0]?.errors?.[0]?.extensions?.details?.currentVersion,
      ).toBe(attendee.version + 1);

      const [row] = await eventAttendeeRows().then((rows) =>
        rows.filter((candidate) => candidate.id === attendee.id),
      );
      expect(row?.version).toBe(attendee.version + 1);
      expect(["First contender", "Second contender"]).toContain(row?.name);
    });

    it("updateAttendee replays the same operation id without re-applying", async () => {
      const attendee = await createApproved("Update Replay");
      const operationId = randomUUID();
      const input = { name: "Applied Once", clientOperationId: operationId };

      const first = await update(attendee.id, input);
      expectNoGraphQLErrors(first);
      expect(first.data?.updateAttendee.version).toBe(attendee.version + 1);

      const second = await update(attendee.id, input);
      expectNoGraphQLErrors(second);
      expect(second.data?.updateAttendee.name).toBe("Applied Once");
      // Replay applies nothing: the version advanced exactly once and only one
      // update activity was recorded.
      expect(second.data?.updateAttendee.version).toBe(attendee.version + 1);
      expect(
        await activityOfType(attendee.id, "attendee.updated"),
      ).toHaveLength(1);
    });

    it("updateAttendee replay wins over a now-stale expectedVersion", async () => {
      const attendee = await createApproved("Replay Beats Version");
      const operationId = randomUUID();
      // The client captured version N, sends the update, and retries it after a
      // timeout: the retry carries the same (now stale) expectedVersion and must
      // replay instead of raising the version CONFLICT.
      const input = {
        name: "Retried Update",
        expectedVersion: attendee.version,
        clientOperationId: operationId,
      };

      const first = await update(attendee.id, input);
      expectNoGraphQLErrors(first);
      const second = await update(attendee.id, input);
      expectNoGraphQLErrors(second);
      expect(second.data?.updateAttendee.version).toBe(attendee.version + 1);
    });
  },
);
