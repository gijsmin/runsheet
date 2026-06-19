import { activityLog } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import {
  type AttendeeFixture,
  seedAttendeeFixture,
} from "@test/helpers/attendee-seed";
import { truncateAll } from "@test/helpers/db";
import { expectNoGraphQLErrors, postGraphQL } from "@test/helpers/graphql";
import { and, eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

/**
 * Approve/decline transition + idempotency coverage (spec 0029 §State
 * Transitions): approve/decline flip status, the inverse re-decision works, and
 * re-issuing the current status is a no-op that records NO duplicate activity.
 */
const CREATE_ATTENDEE = /* GraphQL */ `
  mutation Create($eventId: ID!, $input: CreateAttendeeInput!) {
    createAttendee(eventId: $eventId, input: $input) { id status }
  }
`;
const APPROVE = /* GraphQL */ `
  mutation Approve($id: ID!) { approveAttendee(attendeeId: $id) { id status } }
`;
const DECLINE = /* GraphQL */ `
  mutation Decline($id: ID!) { declineAttendee(attendeeId: $id) { id status } }
`;

describeWithTestApp("approve/decline attendee (resolver)", (getTestApp) => {
  let testApp: TestApp;
  let fixture: AttendeeFixture;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
    fixture = await seedAttendeeFixture(testApp);
  });

  const createAttendee = async (): Promise<string> => {
    const body = await postGraphQL<{ createAttendee: { id: string } }>({
      app: testApp.app,
      query: CREATE_ATTENDEE,
      variables: {
        eventId: fixture.eventId,
        input: {
          guestlistId: fixture.crewGuestlist.id,
          name: "Status Subject",
          customFieldValues: [
            { customFieldId: fixture.crewRequiredField.id, value: "S" },
          ],
        },
      },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(body);
    return body.data?.createAttendee.id ?? "";
  };

  const statusActivity = (attendeeId: string, type: string) =>
    testApp
      .getDb()
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.targetType, "attendee"),
          eq(activityLog.targetId, attendeeId),
          eq(activityLog.type, type),
        ),
      );

  const mutate = (query: string, id: string) =>
    postGraphQL<{
      approveAttendee?: { status: string };
      declineAttendee?: { status: string };
    }>({
      app: testApp.app,
      query,
      variables: { id },
      headers: fixture.owner.auth,
    });

  it("declines then re-approves an attendee, recording one activity per real transition", async () => {
    const id = await createAttendee(); // defaults to approved

    const declined = await mutate(DECLINE, id);
    expectNoGraphQLErrors(declined);
    expect(declined.data?.declineAttendee?.status).toBe("DECLINED");

    const approved = await mutate(APPROVE, id);
    expectNoGraphQLErrors(approved);
    expect(approved.data?.approveAttendee?.status).toBe("APPROVED");

    expect(await statusActivity(id, "attendee.declined")).toHaveLength(1);
    expect(await statusActivity(id, "attendee.approved")).toHaveLength(1);
  });

  it("is idempotent: re-approving an approved attendee records no duplicate activity", async () => {
    const id = await createAttendee(); // already approved

    const again = await mutate(APPROVE, id);
    expectNoGraphQLErrors(again);
    expect(again.data?.approveAttendee?.status).toBe("APPROVED");

    // No transition happened, so no attendee.approved row is written.
    expect(await statusActivity(id, "attendee.approved")).toHaveLength(0);
  });

  it("is idempotent: re-declining a declined attendee records no duplicate activity", async () => {
    const id = await createAttendee();
    await mutate(DECLINE, id);

    const again = await mutate(DECLINE, id);
    expectNoGraphQLErrors(again);
    expect(again.data?.declineAttendee?.status).toBe("DECLINED");

    // Exactly one decline activity total across both calls.
    expect(await statusActivity(id, "attendee.declined")).toHaveLength(1);
  });
});
