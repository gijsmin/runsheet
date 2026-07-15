import { activityLog } from "@runsheet/database";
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
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { and, eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

/**
 * Remark + related-attendee sub-record coverage (spec 0029 §Validation Rules):
 * remarks add/update/soft-delete; related add/remove enforcing same-event,
 * not-self, unique-pair, and the controlled `relationType` key set (a known key
 * is accepted, an unknown / free-text value is rejected).
 */
const CREATE = /* GraphQL */ `
  mutation Create($eventId: ID!, $input: CreateAttendeeInput!) {
    createAttendee(eventId: $eventId, input: $input) { id }
  }
`;
const ADD_REMARK = /* GraphQL */ `
  mutation AddRemark($attendeeId: ID!, $input: CreateAttendeeRemarkInput!) {
    createAttendeeRemark(attendeeId: $attendeeId, input: $input) {
      id remarks { id body }
    }
  }
`;
const UPDATE_REMARK = /* GraphQL */ `
  mutation UpdateRemark($remarkId: ID!, $input: UpdateAttendeeRemarkInput!) {
    updateAttendeeRemark(remarkId: $remarkId, input: $input) { id remarks { id body } }
  }
`;
const DELETE_REMARK = /* GraphQL */ `
  mutation DeleteRemark($remarkId: ID!) {
    deleteAttendeeRemark(remarkId: $remarkId) { id remarks { id body } }
  }
`;
const READ_REMARK_TITLES = /* GraphQL */ `
  query ReadRemarkTitles($id: ID!) {
    attendee(id: $id) { id remarks { id createdByTitle } }
  }
`;
const ADD_RELATED = /* GraphQL */ `
  mutation AddRelated($attendeeId: ID!, $input: AddRelatedAttendeeInput!) {
    addRelatedAttendee(attendeeId: $attendeeId, input: $input) {
      id relatedAttendees { id relationType attendee { id } }
    }
  }
`;
const REMOVE_RELATED = /* GraphQL */ `
  mutation RemoveRelated($attendeeId: ID!, $relatedAttendeeId: ID!) {
    removeRelatedAttendee(attendeeId: $attendeeId, relatedAttendeeId: $relatedAttendeeId) {
      id relatedAttendees { id }
    }
  }
`;

type RemarkRow = { id: string; body: string };
type RelatedRow = {
  id: string;
  relationType: string | null;
  attendee: { id: string };
};

describeWithTestApp("attendee remarks + related (resolver)", (getTestApp) => {
  let testApp: TestApp;
  let fixture: AttendeeFixture;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
    fixture = await seedAttendeeFixture(testApp);
  });

  const createAttendee = async (name: string): Promise<string> => {
    const body = await postGraphQL<{ createAttendee: { id: string } }>({
      app: testApp.app,
      query: CREATE,
      variables: {
        eventId: fixture.eventId,
        input: {
          guestlistId: fixture.crewGuestlist.id,
          name,
          customFieldValues: [
            { customFieldId: fixture.crewRequiredField.id, value: "B" },
          ],
        },
      },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(body);
    return body.data?.createAttendee.id ?? "";
  };

  it("adds, updates, and soft-deletes a remark (body never leaves the remark row)", async () => {
    const id = await createAttendee("Note Subject");

    const added = await postGraphQL<{
      createAttendeeRemark: { remarks: RemarkRow[] };
    }>({
      app: testApp.app,
      query: ADD_REMARK,
      variables: { attendeeId: id, input: { body: "  Allergic to nuts  " } },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(added);
    const remarkId = added.data?.createAttendeeRemark.remarks[0]?.id ?? "";
    expect(added.data?.createAttendeeRemark.remarks[0]?.body).toBe(
      "Allergic to nuts",
    );

    const updated = await postGraphQL<{
      updateAttendeeRemark: { remarks: RemarkRow[] };
    }>({
      app: testApp.app,
      query: UPDATE_REMARK,
      variables: { remarkId, input: { body: "Updated remark" } },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(updated);
    expect(updated.data?.updateAttendeeRemark.remarks[0]?.body).toBe(
      "Updated remark",
    );

    const deleted = await postGraphQL<{
      deleteAttendeeRemark: { remarks: RemarkRow[] };
    }>({
      app: testApp.app,
      query: DELETE_REMARK,
      variables: { remarkId },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(deleted);
    // Soft-deleted remarks drop out of the attendee's remarks list.
    expect(deleted.data?.deleteAttendeeRemark.remarks).toHaveLength(0);

    // A second delete on the now-missing remark is NOT_FOUND.
    const again = await postGraphQL({
      app: testApp.app,
      query: DELETE_REMARK,
      variables: { remarkId },
      headers: fixture.owner.auth,
    });
    expectGraphQLErrorCode(again, "NOT_FOUND");
  });

  it("resolves the author's workspace-member title on a remark (null until set)", async () => {
    const id = await createAttendee("Titled Author");
    const added = await postGraphQL<{
      createAttendeeRemark: { remarks: RemarkRow[] };
    }>({
      app: testApp.app,
      query: ADD_REMARK,
      variables: { attendeeId: id, input: { body: "Backstage briefing" } },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(added);

    type TitleRow = { id: string; createdByTitle: string | null };
    const before = await postGraphQL<{ attendee: { remarks: TitleRow[] } }>({
      app: testApp.app,
      query: READ_REMARK_TITLES,
      variables: { id },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(before);
    expect(before.data?.attendee.remarks[0]?.createdByTitle).toBeNull();

    // Give the author a workspace-member title, then re-read the remark.
    const membership =
      await testApp.repos.workspaceMemberships.findActiveByUserAndWorkspace({
        userId: fixture.owner.id,
        workspaceId: fixture.workspaceId,
      });
    await testApp.repos.workspaceMemberships.updateTitle({
      id: membership?.id ?? "",
      title: "Stage Crew",
    });

    const after = await postGraphQL<{ attendee: { remarks: TitleRow[] } }>({
      app: testApp.app,
      query: READ_REMARK_TITLES,
      variables: { id },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(after);
    expect(after.data?.attendee.remarks[0]?.createdByTitle).toBe("Stage Crew");
  });

  it("nulls createdByTitle once the remark author is no longer an active member", async () => {
    const id = await createAttendee("Author Departs");

    // A second workspace member authors the remark, gets a title, then leaves.
    const author = await registerGraphQLUser(testApp.app);
    const viewerRole = await testApp.repos.roles.findByScopeAndKey({
      scope: "workspace",
      key: "viewer",
    });
    const membership = await testApp.repos.workspaceMemberships.create({
      workspaceId: fixture.workspaceId,
      userId: author.id,
      roleId: viewerRole?.id ?? "",
      status: "active",
      joinedAt: new Date(),
      invitedBy: null,
    });
    await testApp.repos.workspaceMemberships.updateTitle({
      id: membership.id,
      title: "Door Lead",
    });
    await testApp.repos.attendeeRemarks.create({
      workspaceId: fixture.workspaceId,
      eventId: fixture.eventId,
      attendeeId: id,
      body: "Left a remark before leaving",
      createdBy: author.id,
      updatedBy: author.id,
    });

    type TitleRow = { id: string; createdByTitle: string | null };
    const whileActive = await postGraphQL<{
      attendee: { remarks: TitleRow[] };
    }>({
      app: testApp.app,
      query: READ_REMARK_TITLES,
      variables: { id },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(whileActive);
    expect(whileActive.data?.attendee.remarks[0]?.createdByTitle).toBe(
      "Door Lead",
    );

    // The author leaves the workspace; their title must no longer resolve.
    await testApp.repos.workspaceMemberships.markRemoved({
      id: membership.id,
      removedAt: new Date(),
    });

    const afterRemoval = await postGraphQL<{
      attendee: { remarks: TitleRow[] };
    }>({
      app: testApp.app,
      query: READ_REMARK_TITLES,
      variables: { id },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(afterRemoval);
    expect(afterRemoval.data?.attendee.remarks[0]?.createdByTitle).toBeNull();
  });

  it("rejects an empty remark body with INVALID_INPUT", async () => {
    const id = await createAttendee("Empty Note");
    const body = await postGraphQL({
      app: testApp.app,
      query: ADD_REMARK,
      variables: { attendeeId: id, input: { body: "   " } },
      headers: fixture.owner.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("links a related attendee with a known relation key and removes it", async () => {
    const ada = await createAttendee("Ada");
    const grace = await createAttendee("Grace");

    const added = await postGraphQL<{
      addRelatedAttendee: { relatedAttendees: RelatedRow[] };
    }>({
      app: testApp.app,
      query: ADD_RELATED,
      variables: {
        attendeeId: ada,
        input: { relatedAttendeeId: grace, relationType: "plus_one" },
      },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(added);
    const links = added.data?.addRelatedAttendee.relatedAttendees ?? [];
    expect(links).toHaveLength(1);
    expect(links[0]?.relationType).toBe("plus_one");
    expect(links[0]?.attendee.id).toBe(grace);

    const removed = await postGraphQL<{
      removeRelatedAttendee: { relatedAttendees: RelatedRow[] };
    }>({
      app: testApp.app,
      query: REMOVE_RELATED,
      variables: { attendeeId: ada, relatedAttendeeId: grace },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(removed);
    expect(removed.data?.removeRelatedAttendee.relatedAttendees).toHaveLength(
      0,
    );
  });

  it("rejects an unknown / free-text relation type with INVALID_INPUT", async () => {
    const ada = await createAttendee("Ada");
    const grace = await createAttendee("Grace");
    const body = await postGraphQL({
      app: testApp.app,
      query: ADD_RELATED,
      variables: {
        attendeeId: ada,
        input: { relatedAttendeeId: grace, relationType: "bestie" },
      },
      headers: fixture.owner.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("rejects relating an attendee to itself with INVALID_INPUT", async () => {
    const ada = await createAttendee("Ada");
    const body = await postGraphQL({
      app: testApp.app,
      query: ADD_RELATED,
      variables: { attendeeId: ada, input: { relatedAttendeeId: ada } },
      headers: fixture.owner.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("rejects relating an attendee from a different event with INVALID_INPUT", async () => {
    const ada = await createAttendee("Ada");
    const other = await seedAttendeeFixture(testApp);
    const otherBody = await postGraphQL<{ createAttendee: { id: string } }>({
      app: testApp.app,
      query: CREATE,
      variables: {
        eventId: other.eventId,
        input: {
          guestlistId: other.crewGuestlist.id,
          name: "Outsider",
          customFieldValues: [
            { customFieldId: other.crewRequiredField.id, value: "B" },
          ],
        },
      },
      headers: other.owner.auth,
    });
    expectNoGraphQLErrors(otherBody);

    const body = await postGraphQL({
      app: testApp.app,
      query: ADD_RELATED,
      variables: {
        attendeeId: ada,
        input: { relatedAttendeeId: otherBody.data?.createAttendee.id },
      },
      headers: fixture.owner.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("rejects a duplicate relation pair with CONFLICT", async () => {
    const ada = await createAttendee("Ada");
    const grace = await createAttendee("Grace");
    const first = await postGraphQL({
      app: testApp.app,
      query: ADD_RELATED,
      variables: { attendeeId: ada, input: { relatedAttendeeId: grace } },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(first);
    const second = await postGraphQL({
      app: testApp.app,
      query: ADD_RELATED,
      variables: { attendeeId: ada, input: { relatedAttendeeId: grace } },
      headers: fixture.owner.auth,
    });
    expectGraphQLErrorCode(second, "CONFLICT");
  });

  it("replays createAttendeeRemark by clientOperationId without a duplicate", async () => {
    const id = await createAttendee("Replay Subject");
    const operationId = "0f1e2d3c-4b5a-4978-8675-0123456789ab";
    const send = () =>
      postGraphQL<{ createAttendeeRemark: { remarks: RemarkRow[] } }>({
        app: testApp.app,
        query: ADD_REMARK,
        variables: {
          attendeeId: id,
          input: { body: "Gate B only", clientOperationId: operationId },
        },
        headers: fixture.owner.auth,
      });

    const first = await send();
    expectNoGraphQLErrors(first);
    const replay = await send();
    expectNoGraphQLErrors(replay);
    expect(replay.data?.createAttendeeRemark.remarks).toHaveLength(1);

    // The same operation id with a different body is a client bug, not a replay.
    const mismatch = await postGraphQL({
      app: testApp.app,
      query: ADD_REMARK,
      variables: {
        attendeeId: id,
        input: { body: "Different body", clientOperationId: operationId },
      },
      headers: fixture.owner.auth,
    });
    expectGraphQLErrorCode(mismatch, "CONFLICT");
  });

  it("bumps the attendee version on every remark and relation write", async () => {
    const READ_VERSION = /* GraphQL */ `
      query ReadVersion($id: ID!) {
        attendee(id: $id) { id version }
      }
    `;
    const ada = await createAttendee("Watermark");
    const grace = await createAttendee("Counterpart");
    const versionOf = async (): Promise<number> => {
      const body = await postGraphQL<{ attendee: { version: number } }>({
        app: testApp.app,
        query: READ_VERSION,
        variables: { id: ada },
        headers: fixture.owner.auth,
      });
      expectNoGraphQLErrors(body);
      return body.data?.attendee.version ?? -1;
    };

    // Each write must move the offline-sync watermark (mobileEventChanges
    // keysets over updated_at), or devices never learn the child changed.
    let version = await versionOf();

    const added = await postGraphQL<{
      createAttendeeRemark: { remarks: RemarkRow[] };
    }>({
      app: testApp.app,
      query: ADD_REMARK,
      variables: { attendeeId: ada, input: { body: "Watermark check" } },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(added);
    const remarkId = added.data?.createAttendeeRemark.remarks[0]?.id ?? "";
    let next = await versionOf();
    expect(next).toBeGreaterThan(version);
    version = next;

    const updateVariables = {
      remarkId,
      input: {
        body: "Watermark check 2",
        clientOperationId: "88888888-8888-4888-8888-888888888888",
      },
    };
    expectNoGraphQLErrors(
      await postGraphQL({
        app: testApp.app,
        query: UPDATE_REMARK,
        variables: updateVariables,
        headers: fixture.owner.auth,
      }),
    );
    next = await versionOf();
    expect(next).toBeGreaterThan(version);
    version = next;

    // A lost-response retry is receipt-backed: no second version bump/activity.
    expectNoGraphQLErrors(
      await postGraphQL({
        app: testApp.app,
        query: UPDATE_REMARK,
        variables: updateVariables,
        headers: fixture.owner.auth,
      }),
    );
    expect(await versionOf()).toBe(version);
    const remarkUpdates = await testApp
      .getDb()
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.type, "attendee.remark_updated"),
          eq(activityLog.targetId, ada),
        ),
      );
    expect(remarkUpdates).toHaveLength(1);

    expectNoGraphQLErrors(
      await postGraphQL({
        app: testApp.app,
        query: DELETE_REMARK,
        variables: { remarkId },
        headers: fixture.owner.auth,
      }),
    );
    next = await versionOf();
    expect(next).toBeGreaterThan(version);
    version = next;

    expectNoGraphQLErrors(
      await postGraphQL({
        app: testApp.app,
        query: ADD_RELATED,
        variables: { attendeeId: ada, input: { relatedAttendeeId: grace } },
        headers: fixture.owner.auth,
      }),
    );
    next = await versionOf();
    expect(next).toBeGreaterThan(version);
    version = next;

    expectNoGraphQLErrors(
      await postGraphQL({
        app: testApp.app,
        query: REMOVE_RELATED,
        variables: { attendeeId: ada, relatedAttendeeId: grace },
        headers: fixture.owner.auth,
      }),
    );
    next = await versionOf();
    expect(next).toBeGreaterThan(version);
  });
});
