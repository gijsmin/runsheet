import { activityLog } from "@runsheet/database";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import {
  type AttendeeFixture,
  seedAttendeeFixture,
  seedAttendeeViewer,
} from "@test/helpers/attendee-seed";
import { truncateAll } from "@test/helpers/db";
import {
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
} from "@test/helpers/graphql";
import { and, asc, eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";
import { assertSafeActivityMetadata } from "@/core/activity/metadata";
import { seedSystemData } from "@/modules/seed-data/system";

/**
 * Activity recording + safe-metadata coverage (spec 0029 §Activity Log; Task 06
 * for the `attendeeActivity` permission pair). Exercises the full attendee
 * lifecycle through GraphQL, then asserts the persisted `activity_log` rows carry
 * the canonical types and NO free-text/secret metadata: every metadata blob
 * passes the denylist (`assertSafeActivityMetadata`) and never contains raw
 * `name`/`email`/note `body`/custom-field value contents.
 */
const CREATE = /* GraphQL */ `
  mutation Create($eventId: ID!, $input: CreateAttendeeInput!) {
    createAttendee(eventId: $eventId, input: $input) { id }
  }
`;

describeWithTestApp("attendee activity (resolver)", (getTestApp) => {
  let testApp: TestApp;
  let fixture: AttendeeFixture;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
    fixture = await seedAttendeeFixture(testApp);
  });

  const post = <T>(query: string, variables: Record<string, unknown>) =>
    postGraphQL<T>({
      app: testApp.app,
      query,
      variables,
      headers: fixture.owner.auth,
    });

  const attendeeActivityRows = (attendeeId: string) =>
    testApp
      .getDb()
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.targetType, "attendee"),
          eq(activityLog.targetId, attendeeId),
        ),
      )
      .orderBy(asc(activityLog.createdAt));

  // Collects only the string VALUES anywhere in metadata. Marker KEYS like
  // `name`/`email` (e.g. `{ name: { changed: true } }`) are allowed; the
  // free-text/secret CONTENT a user typed must never appear.
  const stringValues = (value: unknown): string[] => {
    if (typeof value === "string") return [value.toLowerCase()];
    if (Array.isArray(value)) return value.flatMap(stringValues);
    if (value && typeof value === "object") {
      return Object.values(value as Record<string, unknown>).flatMap(
        stringValues,
      );
    }
    return [];
  };

  it("records canonical activity types across the lifecycle with safe metadata only", async () => {
    const create = await post<{ createAttendee: { id: string } }>(CREATE, {
      eventId: fixture.eventId,
      input: {
        guestlistId: fixture.crewGuestlist.id,
        name: "Activity Subject",
        email: "secret.person@example.com",
        customFieldValues: [
          { customFieldId: fixture.crewRequiredField.id, value: "Badge" },
        ],
      },
    });
    expectNoGraphQLErrors(create);
    const id = create.data?.createAttendee.id ?? "";

    // Update name/email -> attendee.updated (marker metadata only).
    expectNoGraphQLErrors(
      await post(
        /* GraphQL */ "mutation U($id: ID!, $i: UpdateAttendeeInput!) { updateAttendee(attendeeId: $id, input: $i) { id } }",
        { id, i: { name: "Renamed Person", email: "another@example.com" } },
      ),
    );
    // Decline -> approve.
    expectNoGraphQLErrors(
      await post(
        /* GraphQL */ "mutation D($id: ID!) { declineAttendee(attendeeId: $id) { id } }",
        { id },
      ),
    );
    expectNoGraphQLErrors(
      await post(
        /* GraphQL */ "mutation A($id: ID!) { approveAttendee(attendeeId: $id) { id } }",
        { id },
      ),
    );
    // Note add (body must never reach metadata).
    const noteBody = await post<{
      addAttendeeNote: { notes: Array<{ id: string }> };
    }>(
      /* GraphQL */ "mutation N($id: ID!, $i: AddAttendeeNoteInput!) { addAttendeeNote(attendeeId: $id, input: $i) { id notes { id } } }",
      { id, i: { body: "Top secret medical note" } },
    );
    expectNoGraphQLErrors(noteBody);
    // Move Crew -> VIP (records attendee.moved_guestlist with display ids).
    expectNoGraphQLErrors(
      await post(
        /* GraphQL */ "mutation M($id: ID!, $g: ID!) { changeAttendeeGuestlist(attendeeId: $id, guestlistId: $g) { id } }",
        { id, g: fixture.vipGuestlist.id },
      ),
    );
    // Assign an item.
    const assignBody = await post<{
      assignItem: { assignedItems: Array<{ id: string }> };
    }>(
      /* GraphQL */ "mutation AI($id: ID!, $i: AssignItemInput!) { assignItem(attendeeId: $id, input: $i) { id assignedItems { id } } }",
      { id, i: { itemId: fixture.items.open.id } },
    );
    expectNoGraphQLErrors(assignBody);

    const rows = await attendeeActivityRows(id);
    const types = rows.map((r) => r.type);
    expect(types).toContain("attendee.created");
    expect(types).toContain("attendee.updated");
    expect(types).toContain("attendee.declined");
    expect(types).toContain("attendee.approved");
    expect(types).toContain("attendee.note_added");
    expect(types).toContain("attendee.moved_guestlist");
    expect(types).toContain("assigned_item.created");

    // No portal/briefing/issuing types ever leak into 0029.
    for (const type of types) {
      expect(type).not.toMatch(
        /briefing|submitted|checkin|issued|requested|revoked/,
      );
    }

    for (const row of rows) {
      // Throws if any KEY matches the metadata denylist (token/hash/secret/url/...).
      expect(() => assertSafeActivityMetadata(row.metadata)).not.toThrow();
      const values = stringValues(row.metadata).join(" ");
      // Free-text + sensitive CONTENT must never appear as metadata values.
      expect(values).not.toContain("@example.com");
      expect(values).not.toContain("renamed person");
      expect(values).not.toContain("activity subject");
      expect(values).not.toContain("top secret medical note");
      expect(values).not.toContain("badge");
    }

    // moved_guestlist records the non-secret display ids (CRW-1 -> VIP-1).
    const moved = rows.find((r) => r.type === "attendee.moved_guestlist");
    const movedMeta = moved?.metadata as Record<string, unknown> | undefined;
    expect(movedMeta?.from_display_id).toBe("CRW-1");
    expect(movedMeta?.to_display_id).toBe("VIP-1");
  });

  it("custom_field_value_updated records the field id + a changed marker, never the value", async () => {
    const create = await post<{ createAttendee: { id: string } }>(CREATE, {
      eventId: fixture.eventId,
      input: {
        guestlistId: fixture.crewGuestlist.id,
        name: "Value Activity",
        customFieldValues: [
          { customFieldId: fixture.crewRequiredField.id, value: "Badge" },
        ],
      },
    });
    expectNoGraphQLErrors(create);
    const id = create.data?.createAttendee.id ?? "";

    expectNoGraphQLErrors(
      await post(
        /* GraphQL */ "mutation S($id: ID!, $i: SetAttendeeCustomFieldValuesInput!) { setAttendeeCustomFieldValues(attendeeId: $id, input: $i) { id } }",
        {
          id,
          i: {
            values: [
              { customFieldId: fixture.crewRequiredField.id, value: "Badge" },
              {
                customFieldId: fixture.crewTextField.id,
                value: "Confidential",
              },
            ],
          },
        },
      ),
    );

    const rows = await attendeeActivityRows(id);
    const valueRows = rows.filter(
      (r) => r.type === "attendee.custom_field_value_updated",
    );
    expect(valueRows.length).toBeGreaterThanOrEqual(1);
    for (const row of valueRows) {
      const meta = row.metadata as Record<string, unknown>;
      expect(meta.custom_field_id).toBe(fixture.crewTextField.id);
      expect(meta.changed).toBe(true);
      // The value contents ("Confidential") must never be recorded.
      expect(JSON.stringify(meta)).not.toContain("Confidential");
    }
  });

  it("attendeeActivity requires BOTH event.activity.view and attendee.activity.view", async () => {
    const create = await post<{ createAttendee: { id: string } }>(CREATE, {
      eventId: fixture.eventId,
      input: {
        guestlistId: fixture.crewGuestlist.id,
        name: "Feed Subject",
        customFieldValues: [
          { customFieldId: fixture.crewRequiredField.id, value: "B" },
        ],
      },
    });
    expectNoGraphQLErrors(create);
    const id = create.data?.createAttendee.id ?? "";

    // Owner has both keys.
    const feed = await post<{ attendeeActivity: { totalCount: number } }>(
      /* GraphQL */ "query F($id: ID!) { attendeeActivity(attendeeId: $id, first: 10) { totalCount edges { node { id type } } } }",
      { id },
    );
    expectNoGraphQLErrors(feed);
    expect(feed.data?.attendeeActivity.totalCount).toBeGreaterThanOrEqual(1);
  });

  it("rejects attendeeActivity when the viewer lacks the activity keys (FORBIDDEN)", async () => {
    const create = await post<{ createAttendee: { id: string } }>(CREATE, {
      eventId: fixture.eventId,
      input: {
        guestlistId: fixture.crewGuestlist.id,
        name: "Denied Feed",
        customFieldValues: [
          { customFieldId: fixture.crewRequiredField.id, value: "B" },
        ],
      },
    });
    expectNoGraphQLErrors(create);
    const id = create.data?.createAttendee.id ?? "";

    // Check-in staff has attendee.view but neither event.activity.view nor
    // attendee.activity.view.
    const viewer = await seedAttendeeViewer(testApp, fixture, "checkin_staff");
    const body = await postGraphQL({
      app: testApp.app,
      query:
        /* GraphQL */ "query F($id: ID!) { attendeeActivity(attendeeId: $id, first: 10) { totalCount } }",
      variables: { id },
      headers: viewer.auth,
    });
    expectGraphQLErrorCode(body, "FORBIDDEN");
  });
});
