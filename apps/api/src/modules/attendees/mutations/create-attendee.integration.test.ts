import { activityLog, attendees as attendeesTable } from "@runsheet/database";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import {
  type AttendeeFixture,
  seedAttendeeFixture,
} from "@test/helpers/attendee-seed";
import { truncateAll } from "@test/helpers/db";
import {
  type AuthHeaders,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
} from "@test/helpers/graphql";
import { and, eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";
import { seedSystemData } from "@/modules/seed-data/system";

/**
 * `createAttendee` resolver/GraphQL-layer coverage (spec 0029 Test Plan: create
 * with required-field validation, default `approved`, source `internal`,
 * `display_number` unique per event, and the negative SDL/input guarantees).
 *
 * Display-number concurrency / cross-workspace / cursor / `groupCounts` are
 * already proven at the repository level in `packages/database`
 * (`attendees.repo.integration.test.ts`, `attendees.connection.repo...`), so this
 * suite focuses on the resolver behavior, not the allocator internals.
 */
const CREATE_ATTENDEE = /* GraphQL */ `
  mutation CreateAttendee($eventId: ID!, $input: CreateAttendeeInput!) {
    createAttendee(eventId: $eventId, input: $input) {
      id
      displayNumber
      displayId
      name
      email
      status
      source
      guestlist { id }
      customFieldValues { customField { id } value }
    }
  }
`;

type CreatedAttendee = {
  id: string;
  displayNumber: number;
  displayId: string;
  name: string;
  email: string | null;
  status: string;
  source: string;
  guestlist: { id: string };
  customFieldValues: Array<{ customField: { id: string }; value: unknown }>;
};

describeWithTestApp("createAttendee (resolver)", (getTestApp) => {
  let testApp: TestApp;
  let fixture: AttendeeFixture;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
    fixture = await seedAttendeeFixture(testApp);
  });

  const createAttendee = (
    auth: AuthHeaders,
    input: Record<string, unknown>,
    eventId = fixture.eventId,
  ) =>
    postGraphQL<{ createAttendee: CreatedAttendee }>({
      app: testApp.app,
      query: CREATE_ATTENDEE,
      variables: { eventId, input },
      headers: auth,
    });

  it("creates an internal attendee that defaults to approved with an allocated display id", async () => {
    const body = await createAttendee(fixture.owner.auth, {
      guestlistId: fixture.crewGuestlist.id,
      name: "  Ada Lovelace  ",
      email: "ADA@example.com",
      customFieldValues: [
        { customFieldId: fixture.crewRequiredField.id, value: "ADA" },
      ],
    });
    expectNoGraphQLErrors(body);
    const created = body.data?.createAttendee;
    expect(created?.status).toBe("APPROVED");
    expect(created?.source).toBe("INTERNAL");
    expect(created?.name).toBe("Ada Lovelace");
    expect(created?.email).toBe("ada@example.com");
    expect(created?.displayNumber).toBe(1);
    expect(created?.displayId).toBe("CRW-1");
    expect(created?.guestlist.id).toBe(fixture.crewGuestlist.id);
    expect(created?.customFieldValues).toHaveLength(1);
    expect(created?.customFieldValues[0]?.value).toBe("ADA");

    // Persisted row matches and records exactly one attendee.created activity.
    const row = await testApp.repos.attendees.findById(created?.id ?? "");
    expect(row?.source).toBe("internal");
    expect(row?.status).toBe("approved");
    expect(row?.createdByUserId).toBe(fixture.owner.id);

    const activity = await testApp
      .getDb()
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.targetType, "attendee"),
          eq(activityLog.targetId, created?.id ?? ""),
        ),
      );
    expect(activity.map((a) => a.type)).toEqual(["attendee.created"]);
  });

  it("allocates monotonic display numbers per event (max + 1)", async () => {
    const first = await createAttendee(fixture.owner.auth, {
      guestlistId: fixture.crewGuestlist.id,
      name: "First",
      customFieldValues: [
        { customFieldId: fixture.crewRequiredField.id, value: "F" },
      ],
    });
    const second = await createAttendee(fixture.owner.auth, {
      guestlistId: fixture.crewGuestlist.id,
      name: "Second",
      customFieldValues: [
        { customFieldId: fixture.crewRequiredField.id, value: "S" },
      ],
    });
    expectNoGraphQLErrors(first);
    expectNoGraphQLErrors(second);
    expect(first.data?.createAttendee.displayNumber).toBe(1);
    expect(second.data?.createAttendee.displayNumber).toBe(2);
  });

  it("allows an optional email and stores null when omitted", async () => {
    const body = await createAttendee(fixture.owner.auth, {
      guestlistId: fixture.crewGuestlist.id,
      name: "No Email",
      customFieldValues: [
        { customFieldId: fixture.crewRequiredField.id, value: "NE" },
      ],
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.createAttendee.email).toBeNull();
  });

  it("rejects an empty name with INVALID_INPUT", async () => {
    const body = await createAttendee(fixture.owner.auth, {
      guestlistId: fixture.crewGuestlist.id,
      name: "   ",
      customFieldValues: [
        { customFieldId: fixture.crewRequiredField.id, value: "X" },
      ],
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("rejects a malformed email with INVALID_INPUT", async () => {
    const body = await createAttendee(fixture.owner.auth, {
      guestlistId: fixture.crewGuestlist.id,
      name: "Bad Email",
      email: "not-an-email",
      customFieldValues: [
        { customFieldId: fixture.crewRequiredField.id, value: "X" },
      ],
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("rejects creation when a required custom field is missing", async () => {
    const body = await createAttendee(fixture.owner.auth, {
      guestlistId: fixture.crewGuestlist.id,
      name: "Missing Required",
      customFieldValues: [],
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("rejects a value for a field outside the target guestlist", async () => {
    const body = await createAttendee(fixture.owner.auth, {
      guestlistId: fixture.crewGuestlist.id,
      name: "Wrong Field",
      customFieldValues: [
        { customFieldId: fixture.crewRequiredField.id, value: "OK" },
        // gateRequiredField belongs to the Gate guestlist, not Crew.
        { customFieldId: fixture.gateRequiredField.id, value: "nope" },
      ],
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("rejects a guestlist from a different event with INVALID_INPUT", async () => {
    const other = await seedAttendeeFixture(testApp);
    const body = await createAttendee(fixture.owner.auth, {
      guestlistId: other.crewGuestlist.id,
      name: "Cross Event",
      customFieldValues: [],
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
    // Nothing was created in the target event.
    const rows = await testApp
      .getDb()
      .select()
      .from(attendeesTable)
      .where(eq(attendeesTable.eventId, fixture.eventId));
    expect(rows).toHaveLength(0);
  });

  it("rejects internal-only / server-allocated fields supplied through the input (SDL strips them)", async () => {
    // `source`, `status`, `displayNumber`, and order linkage are not part of
    // CreateAttendeeInput, so the GraphQL layer rejects them as unknown fields.
    for (const extra of [
      { source: "ORDER_PORTAL" },
      { status: "PENDING" },
      { displayNumber: 99 },
      { orderId: "00000000-0000-0000-0000-000000000000" },
    ]) {
      const body = await createAttendee(fixture.owner.auth, {
        guestlistId: fixture.crewGuestlist.id,
        name: "Sneaky",
        customFieldValues: [
          { customFieldId: fixture.crewRequiredField.id, value: "S" },
        ],
        ...extra,
      });
      expect(body.errors, JSON.stringify(extra)).toBeDefined();
    }
  });
});
