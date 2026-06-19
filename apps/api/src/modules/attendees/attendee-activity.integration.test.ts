import { activityLog, customFields } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import {
  type AttendeeFixture,
  seedAttendeeFixture,
  seedAttendeeViewer,
} from "@test/helpers/attendee-seed";
import { truncateAll } from "@test/helpers/db";
import { insertTestEventMembership } from "@test/helpers/events";
import {
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { getSystemRole, insertTestMembership } from "@test/helpers/workspaces";
import { and, asc, eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";
import { assertSafeActivityMetadata } from "@/core/activity/metadata";

const SET_VALUES = /* GraphQL */ `
  mutation S($id: ID!, $i: SetAttendeeCustomFieldValuesInput!) {
    setAttendeeCustomFieldValues(attendeeId: $id, input: $i) { id }
  }
`;

/**
 * Activity recording + audit-metadata coverage. Attendee field auditing now
 * stores before/after values (reversing the original spec 0029 "values never
 * recorded" rule): core `name`/`email` changes carry
 * `{ old_display_value, new_display_value }`, and custom-field changes carry a
 * structured `audit` object whose display values honor the field's
 * `activity_audit_visibility` policy. Read access redacts custom-field values
 * unless the viewer has `guestlist.custom_fields.view`. Remark bodies are never
 * audited, and every metadata blob still passes the denylist
 * (`assertSafeActivityMetadata`).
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

    // Update name/email -> attendee.updated (now carries before/after values).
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
    // Remark add (body must never reach metadata).
    const remarkBody = await post<{
      createAttendeeRemark: { remarks: Array<{ id: string }> };
    }>(
      /* GraphQL */ "mutation N($id: ID!, $i: CreateAttendeeRemarkInput!) { createAttendeeRemark(attendeeId: $id, input: $i) { id remarks { id } } }",
      { id, i: { body: "Top secret medical remark" } },
    );
    expectNoGraphQLErrors(remarkBody);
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
    expect(types).toContain("attendee.remark_added");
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
      // Remark bodies are never audited (no value/marker for them).
      expect(values).not.toContain("top secret medical remark");
    }

    // attendee.updated now records the core name/email before -> after values.
    const updated = rows.find((r) => r.type === "attendee.updated");
    const updatedMeta = updated?.metadata as
      | Record<string, unknown>
      | undefined;
    expect(updatedMeta?.name).toEqual({
      old_display_value: "Activity Subject",
      new_display_value: "Renamed Person",
    });
    expect(updatedMeta?.email).toEqual({
      old_display_value: "secret.person@example.com",
      new_display_value: "another@example.com",
    });

    // moved_guestlist records the non-secret display ids (CRW-1 -> VIP-1).
    const moved = rows.find((r) => r.type === "attendee.moved_guestlist");
    const movedMeta = moved?.metadata as Record<string, unknown> | undefined;
    expect(movedMeta?.from_display_id).toBe("CRW-1");
    expect(movedMeta?.to_display_id).toBe("VIP-1");
  });

  // Creates a crew attendee (satisfying the required badge field) plus any extra
  // initial custom-field values, and returns its id.
  const createCrewAttendee = async (
    extra: Array<{ customFieldId: string; value: unknown }> = [],
  ): Promise<string> => {
    const create = await post<{ createAttendee: { id: string } }>(CREATE, {
      eventId: fixture.eventId,
      input: {
        guestlistId: fixture.crewGuestlist.id,
        name: "Value Activity",
        customFieldValues: [
          { customFieldId: fixture.crewRequiredField.id, value: "Badge" },
          ...extra,
        ],
      },
    });
    expectNoGraphQLErrors(create);
    return create.data?.createAttendee.id ?? "";
  };

  const setFieldPolicy = (
    fieldId: string,
    policy: "none" | "field_only" | "field_and_values",
  ) =>
    testApp
      .getDb()
      .update(customFields)
      .set({ activityAuditVisibility: policy })
      .where(eq(customFields.id, fieldId));

  const customFieldAuditRows = async (attendeeId: string) =>
    (await attendeeActivityRows(attendeeId)).filter(
      (r) => r.type === "attendee.custom_field_value_updated",
    );

  it("records a structured audit with display LABELS (never option ids) for a field_and_values change", async () => {
    const id = await createCrewAttendee([
      { customFieldId: fixture.crewSelectField.id, value: "m" },
    ]);
    expectNoGraphQLErrors(
      await post(SET_VALUES, {
        id,
        i: {
          values: [
            { customFieldId: fixture.crewRequiredField.id, value: "Badge" },
            { customFieldId: fixture.crewSelectField.id, value: "l" },
          ],
        },
      }),
    );

    const [row] = await customFieldAuditRows(id);
    const audit = (row?.metadata as { audit?: Record<string, unknown> }).audit;
    expect(audit).toMatchObject({
      field_id: fixture.crewSelectField.id,
      field_label: "Shirt size",
      field_type: "select",
      audit_visibility: "field_and_values",
      change_kind: "changed",
      old_display_value: "M",
      new_display_value: "L",
    });
    // Raw option ids ("m"/"l") must never appear — only the resolved labels.
    expect(JSON.stringify(audit)).not.toContain('"m"');
    expect(JSON.stringify(audit)).not.toContain('"l"');
  });

  it("field_only policy records the field + change kind but no values", async () => {
    await setFieldPolicy(fixture.crewTextField.id, "field_only");
    const id = await createCrewAttendee();
    expectNoGraphQLErrors(
      await post(SET_VALUES, {
        id,
        i: {
          values: [
            { customFieldId: fixture.crewRequiredField.id, value: "Badge" },
            { customFieldId: fixture.crewTextField.id, value: "Confidential" },
          ],
        },
      }),
    );

    const [row] = await customFieldAuditRows(id);
    const audit = (row?.metadata as { audit?: Record<string, unknown> }).audit;
    expect(audit).toMatchObject({
      field_id: fixture.crewTextField.id,
      audit_visibility: "field_only",
      change_kind: "added",
    });
    expect(audit).not.toHaveProperty("old_display_value");
    expect(audit).not.toHaveProperty("new_display_value");
    // The typed value ("Confidential") must never be recorded under field_only.
    expect(JSON.stringify(audit)).not.toContain("Confidential");
  });

  it("none policy records no activity row for the field", async () => {
    await setFieldPolicy(fixture.crewTextField.id, "none");
    const id = await createCrewAttendee();
    expectNoGraphQLErrors(
      await post(SET_VALUES, {
        id,
        i: {
          values: [
            { customFieldId: fixture.crewRequiredField.id, value: "Badge" },
            { customFieldId: fixture.crewTextField.id, value: "Anything" },
          ],
        },
      }),
    );

    const rows = await customFieldAuditRows(id);
    expect(rows).toHaveLength(0);
  });

  it("redacts custom-field values for a viewer without guestlist.custom_fields.view", async () => {
    const id = await createCrewAttendee([
      { customFieldId: fixture.crewSelectField.id, value: "m" },
    ]);
    expectNoGraphQLErrors(
      await post(SET_VALUES, {
        id,
        i: {
          values: [
            { customFieldId: fixture.crewRequiredField.id, value: "Badge" },
            { customFieldId: fixture.crewSelectField.id, value: "l" },
          ],
        },
      }),
    );
    // Also change core name/email so the feed has an attendee.updated row whose
    // values are NOT governed by custom-field visibility.
    expectNoGraphQLErrors(
      await post(
        /* GraphQL */ "mutation U($id: ID!, $i: UpdateAttendeeInput!) { updateAttendee(attendeeId: $id, input: $i) { id } }",
        { id, i: { name: "Renamed Crew", email: "renamed@example.com" } },
      ),
    );

    const FEED = /* GraphQL */ `
      query F($id: ID!) {
        attendeeActivity(attendeeId: $id, first: 25) {
          edges { node { type metadata } }
        }
      }
    `;
    type FeedNode = { type: string; metadata: Record<string, unknown> };
    const auditFromFeed = (
      data: unknown,
    ): Record<string, unknown> | undefined => {
      const edges =
        (
          data as {
            attendeeActivity?: { edges?: Array<{ node: FeedNode }> };
          }
        ).attendeeActivity?.edges ?? [];
      const node = edges.find(
        (e) => e.node.type === "attendee.custom_field_value_updated",
      )?.node;
      return (node?.metadata as { audit?: Record<string, unknown> })?.audit;
    };

    // Owner has guestlist.custom_fields.view → sees the display values.
    const ownerFeed = await post<unknown>(FEED, { id });
    expectNoGraphQLErrors(ownerFeed);
    const ownerAudit = auditFromFeed(ownerFeed.data);
    expect(ownerAudit?.new_display_value).toBe("L");
    expect(ownerAudit?.values_redacted).toBeUndefined();

    // A viewer with activity access but WITHOUT guestlist.custom_fields.view.
    const db = testApp.getDb();
    const viewer = await registerGraphQLUser(testApp.app);
    const workspaceViewerRole = await getSystemRole(db, "workspace", "viewer");
    const membership = await insertTestMembership(db, {
      workspaceId: fixture.workspaceId,
      userId: viewer.id,
      roleId: workspaceViewerRole.id,
    });
    const role = await testApp.repos.roles.createCustom({
      workspaceId: fixture.workspaceId,
      scope: "event",
      name: "Activity without field values",
      permissions: [
        "event.view",
        "event.activity.view",
        "attendee.view",
        "attendee.activity.view",
      ],
    });
    await insertTestEventMembership(db, {
      workspaceId: fixture.workspaceId,
      eventId: fixture.eventId,
      workspaceMembershipId: membership.id,
      roleId: role.id,
      createdBy: fixture.owner.id,
    });

    const viewerFeed = await postGraphQL<unknown>({
      app: testApp.app,
      query: FEED,
      variables: { id },
      headers: viewer.auth,
    });
    expectNoGraphQLErrors(viewerFeed);
    const viewerAudit = auditFromFeed(viewerFeed.data);
    expect(viewerAudit?.field_label).toBe("Shirt size");
    expect(viewerAudit?.values_redacted).toBe(true);
    expect(viewerAudit).not.toHaveProperty("old_display_value");
    expect(viewerAudit).not.toHaveProperty("new_display_value");
    expect(JSON.stringify(viewerAudit)).not.toContain('"L"');

    // Core name/email are NOT governed by custom-field visibility: the SAME
    // viewer (who lacks guestlist.custom_fields.view) still sees their
    // before/after on the attendee.updated row.
    const coreFieldFromFeed = (data: unknown, field: "name" | "email") => {
      const edges =
        (
          data as {
            attendeeActivity?: { edges?: Array<{ node: FeedNode }> };
          }
        ).attendeeActivity?.edges ?? [];
      const node = edges.find((e) => e.node.type === "attendee.updated")?.node;
      return (node?.metadata as Record<string, unknown> | undefined)?.[field] as
        | Record<string, unknown>
        | undefined;
    };
    expect(coreFieldFromFeed(viewerFeed.data, "name")?.new_display_value).toBe(
      "Renamed Crew",
    );
    expect(coreFieldFromFeed(viewerFeed.data, "email")?.new_display_value).toBe(
      "renamed@example.com",
    );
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

  it("resolves targetAttendee on attendee-targeted activity rows (with attendee.view)", async () => {
    const create = await post<{ createAttendee: { id: string } }>(CREATE, {
      eventId: fixture.eventId,
      input: {
        guestlistId: fixture.crewGuestlist.id,
        name: "Targeted Attendee",
        customFieldValues: [
          { customFieldId: fixture.crewRequiredField.id, value: "B" },
        ],
      },
    });
    expectNoGraphQLErrors(create);
    const id = create.data?.createAttendee.id ?? "";

    const feed = await post<{
      attendeeActivity: {
        edges: Array<{
          node: {
            type: string;
            targetAttendee: { id: string; name: string } | null;
          };
        }>;
      };
    }>(
      /* GraphQL */ "query F($id: ID!) { attendeeActivity(attendeeId: $id, first: 10) { edges { node { type targetAttendee { id name } } } } }",
      { id },
    );
    expectNoGraphQLErrors(feed);
    const created = feed.data?.attendeeActivity.edges.find(
      (e) => e.node.type === "attendee.created",
    )?.node;
    expect(created?.targetAttendee?.id).toBe(id);
    expect(created?.targetAttendee?.name).toBe("Targeted Attendee");
  });
});
