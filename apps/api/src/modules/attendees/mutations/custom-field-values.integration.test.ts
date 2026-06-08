import { customFields } from "@runsheet/database";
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
import { eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";
import { seedSystemData } from "@/modules/seed-data/system";

/**
 * Custom-field value + guestlist-move coverage (spec 0029 §Validation Rules /
 * §State Transitions): values persist + validate against the current guestlist's
 * ACTIVE fields, are preserved (not deleted) and hidden across a guestlist move,
 * a value for a field outside the current guestlist is rejected, and a move is
 * rejected when the target's required active fields are unsatisfied.
 */
const CREATE_ATTENDEE = /* GraphQL */ `
  mutation Create($eventId: ID!, $input: CreateAttendeeInput!) {
    createAttendee(eventId: $eventId, input: $input) {
      id
      customFieldValues { customField { id } value }
    }
  }
`;
const SET_VALUES = /* GraphQL */ `
  mutation SetValues($attendeeId: ID!, $input: SetAttendeeCustomFieldValuesInput!) {
    setAttendeeCustomFieldValues(attendeeId: $attendeeId, input: $input) {
      id
      customFieldValues { customField { id } value }
    }
  }
`;
const CHANGE_GUESTLIST = /* GraphQL */ `
  mutation Move($attendeeId: ID!, $guestlistId: ID!) {
    changeAttendeeGuestlist(attendeeId: $attendeeId, guestlistId: $guestlistId) {
      id
      displayNumber
      displayId
      guestlist { id }
      customFieldValues { customField { id } value }
    }
  }
`;
const ATTENDEE_VALUES = /* GraphQL */ `
  query A($id: ID!) {
    attendee(id: $id) {
      id
      displayNumber
      customFieldValues { customField { id } value }
    }
  }
`;

type ValueRow = { customField: { id: string }; value: unknown };

describeWithTestApp("attendee custom-field values (resolver)", (getTestApp) => {
  let testApp: TestApp;
  let fixture: AttendeeFixture;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
    fixture = await seedAttendeeFixture(testApp);
  });

  const createCrewAttendee = async (
    values: Array<{ customFieldId: string; value: unknown }>,
  ): Promise<string> => {
    const body = await postGraphQL<{ createAttendee: { id: string } }>({
      app: testApp.app,
      query: CREATE_ATTENDEE,
      variables: {
        eventId: fixture.eventId,
        input: {
          guestlistId: fixture.crewGuestlist.id,
          name: "Value Subject",
          customFieldValues: values,
        },
      },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(body);
    return body.data?.createAttendee.id ?? "";
  };

  const setValues = (
    auth: AuthHeaders,
    attendeeId: string,
    values: Array<{ customFieldId: string; value: unknown }>,
  ) =>
    postGraphQL<{
      setAttendeeCustomFieldValues: { customFieldValues: ValueRow[] };
    }>({
      app: testApp.app,
      query: SET_VALUES,
      variables: { attendeeId, input: { values } },
      headers: auth,
    });

  const moveTo = (attendeeId: string, guestlistId: string) =>
    postGraphQL<{
      changeAttendeeGuestlist: {
        displayNumber: number;
        displayId: string;
        guestlist: { id: string };
        customFieldValues: ValueRow[];
      };
    }>({
      app: testApp.app,
      query: CHANGE_GUESTLIST,
      variables: { attendeeId, guestlistId },
      headers: fixture.owner.auth,
    });

  const readValues = async (attendeeId: string) => {
    const body = await postGraphQL<{
      attendee: { displayNumber: number; customFieldValues: ValueRow[] };
    }>({
      app: testApp.app,
      query: ATTENDEE_VALUES,
      variables: { id: attendeeId },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(body);
    return body.data?.attendee;
  };

  const valuesById = (rows: ValueRow[] | undefined) =>
    new Map((rows ?? []).map((row) => [row.customField.id, row.value]));

  it("persists and validates values against the active guestlist fields", async () => {
    const id = await createCrewAttendee([
      { customFieldId: fixture.crewRequiredField.id, value: "Badge" },
    ]);

    const ok = await setValues(fixture.owner.auth, id, [
      { customFieldId: fixture.crewRequiredField.id, value: "Badge" },
      { customFieldId: fixture.crewTextField.id, value: "Vegan" },
      { customFieldId: fixture.crewSelectField.id, value: "m" },
    ]);
    expectNoGraphQLErrors(ok);
    const stored = valuesById(
      ok.data?.setAttendeeCustomFieldValues.customFieldValues,
    );
    expect(stored.get(fixture.crewTextField.id)).toBe("Vegan");
    expect(stored.get(fixture.crewSelectField.id)).toBe("m");
  });

  it("rejects a select value outside the field options with INVALID_INPUT", async () => {
    const id = await createCrewAttendee([
      { customFieldId: fixture.crewRequiredField.id, value: "Badge" },
    ]);
    const body = await setValues(fixture.owner.auth, id, [
      { customFieldId: fixture.crewRequiredField.id, value: "Badge" },
      { customFieldId: fixture.crewSelectField.id, value: "xxl" },
    ]);
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("rejects clearing a required field with INVALID_INPUT", async () => {
    const id = await createCrewAttendee([
      { customFieldId: fixture.crewRequiredField.id, value: "Badge" },
    ]);
    // Full-replace set omitting the required badge field clears it -> rejected.
    const body = await setValues(fixture.owner.auth, id, [
      { customFieldId: fixture.crewTextField.id, value: "Vegan" },
    ]);
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("allows editing other fields while a required field is already empty (added after creation)", async () => {
    const id = await createCrewAttendee([
      { customFieldId: fixture.crewRequiredField.id, value: "Badge" },
    ]);
    // Make the (currently empty) Meal field required AFTER creation, mimicking a
    // required field added once attendees already exist. The attendee now has a
    // required-but-empty field it never had a value for.
    await testApp
      .getDb()
      .update(customFields)
      .set({ required: true })
      .where(eq(customFields.id, fixture.crewTextField.id));

    // Editing the (optional) select must still succeed: an already-empty required
    // field is not being cleared, so it does not block the edit.
    const ok = await setValues(fixture.owner.auth, id, [
      { customFieldId: fixture.crewRequiredField.id, value: "Badge" },
      { customFieldId: fixture.crewSelectField.id, value: "m" },
    ]);
    expectNoGraphQLErrors(ok);
    const stored = valuesById(
      ok.data?.setAttendeeCustomFieldValues.customFieldValues,
    );
    expect(stored.get(fixture.crewSelectField.id)).toBe("m");

    // But CLEARING the filled required badge field is still rejected.
    const cleared = await setValues(fixture.owner.auth, id, [
      { customFieldId: fixture.crewRequiredField.id, value: null },
      { customFieldId: fixture.crewSelectField.id, value: "m" },
    ]);
    expectGraphQLErrorCode(cleared, "INVALID_INPUT");
  });

  it("rejects a value for a field outside the current guestlist with INVALID_INPUT", async () => {
    const id = await createCrewAttendee([
      { customFieldId: fixture.crewRequiredField.id, value: "Badge" },
    ]);
    const body = await setValues(fixture.owner.auth, id, [
      { customFieldId: fixture.crewRequiredField.id, value: "Badge" },
      { customFieldId: fixture.gateRequiredField.id, value: "1234" },
    ]);
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("preserves display_number + values across a move and hides fields absent on the target", async () => {
    const id = await createCrewAttendee([
      { customFieldId: fixture.crewRequiredField.id, value: "Badge" },
      { customFieldId: fixture.crewTextField.id, value: "Vegan" },
    ]);
    await testApp.repos.assignedItems.create({
      workspaceId: fixture.workspaceId,
      eventId: fixture.eventId,
      attendeeId: id,
      itemId: fixture.items.open.id,
      createdByUserId: fixture.owner.id,
    });
    const before = await readValues(id);
    expect(before?.displayNumber).toBe(1);

    // Crew -> VIP succeeds (VIP has no required field); display_number is
    // preserved and the prefix changes (CRW-1 -> VIP-1).
    const moved = await moveTo(id, fixture.vipGuestlist.id);
    expectNoGraphQLErrors(moved);
    expect(moved.data?.changeAttendeeGuestlist.guestlist.id).toBe(
      fixture.vipGuestlist.id,
    );
    expect(moved.data?.changeAttendeeGuestlist.displayNumber).toBe(1);
    expect(moved.data?.changeAttendeeGuestlist.displayId).toBe("VIP-1");

    // Moving back to Crew surfaces the PRESERVED Crew values again — they were
    // never deleted by the move.
    const back = await moveTo(id, fixture.crewGuestlist.id);
    expectNoGraphQLErrors(back);
    const onCrew = valuesById(
      back.data?.changeAttendeeGuestlist.customFieldValues,
    );
    expect(onCrew.get(fixture.crewTextField.id)).toBe("Vegan");
    expect(onCrew.get(fixture.crewRequiredField.id)).toBe("Badge");
  });

  it("rejects a move when an assigned item is unavailable on the target guestlist", async () => {
    const id = await createCrewAttendee([
      { customFieldId: fixture.crewRequiredField.id, value: "Badge" },
    ]);
    await testApp.repos.assignedItems.create({
      workspaceId: fixture.workspaceId,
      eventId: fixture.eventId,
      attendeeId: id,
      itemId: fixture.items.crewOnly.id,
      createdByUserId: fixture.owner.id,
    });

    const body = await moveTo(id, fixture.vipGuestlist.id);
    expectGraphQLErrorCode(body, "ASSIGNED_ITEM_GUESTLIST_UNAVAILABLE");

    const after = await readValues(id);
    expect(after?.displayNumber).toBe(1);
  });

  // SPEC REQUIREMENT (0029 §Decisions Applied / §State Transitions): values for
  // fields NOT on the attendee's current guestlist are PRESERVED in storage but
  // HIDDEN from reads. The read path (`Attendee.customFieldValues`) filters the
  // stored rows to the current guestlist's active fields at read time (see
  // `apps/api/src/modules/attendees/fields.ts`), so values from a previous
  // guestlist drop out of the response while remaining in the DB — proven by the
  // "Moving back ... surfaces the PRESERVED values" case above.
  it("hides values for fields absent on the current guestlist (preserved in storage)", async () => {
    const id = await createCrewAttendee([
      { customFieldId: fixture.crewRequiredField.id, value: "Badge" },
      { customFieldId: fixture.crewTextField.id, value: "Vegan" },
    ]);
    const moved = await moveTo(id, fixture.vipGuestlist.id);
    expectNoGraphQLErrors(moved);
    const onVip = valuesById(
      moved.data?.changeAttendeeGuestlist.customFieldValues,
    );
    // Crew fields are not active on VIP, so they must be hidden from the read.
    expect(onVip.has(fixture.crewTextField.id)).toBe(false);
    expect(onVip.has(fixture.crewRequiredField.id)).toBe(false);
  });

  it("rejects a move when the target guestlist's required fields are unsatisfied", async () => {
    const id = await createCrewAttendee([
      { customFieldId: fixture.crewRequiredField.id, value: "Badge" },
    ]);
    // Gate requires `gate_code`, which the Crew attendee lacks -> move rejected.
    const body = await moveTo(id, fixture.gateGuestlist.id);
    expectGraphQLErrorCode(body, "INVALID_INPUT");

    // The attendee stays on Crew with its original value intact.
    const after = await readValues(id);
    expect(
      valuesById(after?.customFieldValues).get(fixture.crewRequiredField.id),
    ).toBe("Badge");
  });
});
