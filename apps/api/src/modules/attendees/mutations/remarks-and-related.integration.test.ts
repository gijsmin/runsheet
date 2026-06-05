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
} from "@test/helpers/graphql";
import { beforeEach, expect, it } from "vitest";
import { seedSystemData } from "@/modules/seed-data/system";

/**
 * Note + related-attendee sub-record coverage (spec 0029 §Validation Rules):
 * notes add/update/soft-delete; related add/remove enforcing same-event,
 * not-self, unique-pair, and the controlled `relationType` key set (a known key
 * is accepted, an unknown / free-text value is rejected).
 */
const CREATE = /* GraphQL */ `
  mutation Create($eventId: ID!, $input: CreateAttendeeInput!) {
    createAttendee(eventId: $eventId, input: $input) { id }
  }
`;
const ADD_NOTE = /* GraphQL */ `
  mutation AddNote($attendeeId: ID!, $input: CreateAttendeeRemarkInput!) {
    createAttendeeRemark(attendeeId: $attendeeId, input: $input) {
      id notes { id body }
    }
  }
`;
const UPDATE_NOTE = /* GraphQL */ `
  mutation UpdateNote($remarkId: ID!, $input: UpdateAttendeeRemarkInput!) {
    updateAttendeeRemark(remarkId: $remarkId, input: $input) { id notes { id body } }
  }
`;
const DELETE_NOTE = /* GraphQL */ `
  mutation DeleteNote($remarkId: ID!) {
    deleteAttendeeRemark(remarkId: $remarkId) { id notes { id body } }
  }
`;
const READ_NOTE_TITLES = /* GraphQL */ `
  query ReadNoteTitles($id: ID!) {
    attendee(id: $id) { id notes { id createdByTitle } }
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

type NoteRow = { id: string; body: string };
type RelatedRow = {
  id: string;
  relationType: string | null;
  attendee: { id: string };
};

describeWithTestApp("attendee notes + related (resolver)", (getTestApp) => {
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

  it("adds, updates, and soft-deletes a note (body never leaves the note row)", async () => {
    const id = await createAttendee("Note Subject");

    const added = await postGraphQL<{
      createAttendeeRemark: { notes: NoteRow[] };
    }>({
      app: testApp.app,
      query: ADD_NOTE,
      variables: { attendeeId: id, input: { body: "  Allergic to nuts  " } },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(added);
    const remarkId = added.data?.createAttendeeRemark.notes[0]?.id ?? "";
    expect(added.data?.createAttendeeRemark.notes[0]?.body).toBe(
      "Allergic to nuts",
    );

    const updated = await postGraphQL<{
      updateAttendeeRemark: { notes: NoteRow[] };
    }>({
      app: testApp.app,
      query: UPDATE_NOTE,
      variables: { remarkId, input: { body: "Updated note" } },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(updated);
    expect(updated.data?.updateAttendeeRemark.notes[0]?.body).toBe(
      "Updated note",
    );

    const deleted = await postGraphQL<{
      deleteAttendeeRemark: { notes: NoteRow[] };
    }>({
      app: testApp.app,
      query: DELETE_NOTE,
      variables: { remarkId },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(deleted);
    // Soft-deleted notes drop out of the attendee's notes list.
    expect(deleted.data?.deleteAttendeeRemark.notes).toHaveLength(0);

    // A second delete on the now-missing note is NOT_FOUND.
    const again = await postGraphQL({
      app: testApp.app,
      query: DELETE_NOTE,
      variables: { remarkId },
      headers: fixture.owner.auth,
    });
    expectGraphQLErrorCode(again, "NOT_FOUND");
  });

  it("resolves the author's workspace-member title on a note (null until set)", async () => {
    const id = await createAttendee("Titled Author");
    const added = await postGraphQL<{
      createAttendeeRemark: { notes: NoteRow[] };
    }>({
      app: testApp.app,
      query: ADD_NOTE,
      variables: { attendeeId: id, input: { body: "Backstage briefing" } },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(added);

    type TitleRow = { id: string; createdByTitle: string | null };
    const before = await postGraphQL<{ attendee: { notes: TitleRow[] } }>({
      app: testApp.app,
      query: READ_NOTE_TITLES,
      variables: { id },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(before);
    expect(before.data?.attendee.notes[0]?.createdByTitle).toBeNull();

    // Give the author a workspace-member title, then re-read the note.
    const membership =
      await testApp.repos.workspaceMemberships.findActiveByUserAndWorkspace({
        userId: fixture.owner.id,
        workspaceId: fixture.workspaceId,
      });
    await testApp.repos.workspaceMemberships.updateTitle({
      id: membership?.id ?? "",
      title: "Stage Crew",
    });

    const after = await postGraphQL<{ attendee: { notes: TitleRow[] } }>({
      app: testApp.app,
      query: READ_NOTE_TITLES,
      variables: { id },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(after);
    expect(after.data?.attendee.notes[0]?.createdByTitle).toBe("Stage Crew");
  });

  it("rejects an empty note body with INVALID_INPUT", async () => {
    const id = await createAttendee("Empty Note");
    const body = await postGraphQL({
      app: testApp.app,
      query: ADD_NOTE,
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
});
