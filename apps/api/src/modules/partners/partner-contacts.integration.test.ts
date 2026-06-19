import { partnerContacts } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  type GraphQLBody,
  postGraphQL,
} from "@test/helpers/graphql";
import {
  type PartnerWorkspaceFixture,
  seedContact,
  seedPartner,
  seedPartnerWorkspace,
} from "@test/helpers/partner-seed";
import { and, eq, isNull } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

/**
 * Partner-contact lifecycle + single-primary coverage (spec 0030 §Test Plan;
 * Task 08). Exercises contact create/update/archive/restore and the
 * single-primary invariant end-to-end through GraphQL, plus the
 * partial-unique-index backstop at the DB level: setting a new primary clears
 * the previous; create-as-primary and update→primary both clear the previous;
 * archiving the primary clears `is_primary`; restore never auto-restores
 * primary; zero-primary is allowed; and a second concurrent active primary
 * inserted past the resolver transaction is rejected by the index.
 */

describeWithTestApp("partner contacts + single-primary", (getTestApp) => {
  let testApp: TestApp;
  let fixture: PartnerWorkspaceFixture;
  let partnerId: string;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
    fixture = await seedPartnerWorkspace(testApp);
    const partner = await seedPartner(testApp, {
      workspaceId: fixture.workspaceId,
      name: "Contacts Partner",
      ownerUserId: fixture.owner.id,
    });
    partnerId = partner.id;
  });

  const owner = () => fixture.owner.auth;

  it("creates, updates, archives, and restores a contact (happy path)", async () => {
    const created = await runCreateContact(testApp, partnerId, owner(), {
      firstName: "Dana",
      lastName: "Lopez",
      email: "Dana@Example.com",
      role: "Booker",
    });
    expectNoGraphQLErrors(created);
    const contact = created.data?.createPartnerContact;
    expect(contact?.firstName).toBe("Dana");
    expect(contact?.email).toBe("dana@example.com"); // lowercased
    expect(contact?.isPrimary).toBe(false);
    const contactId = contact?.id ?? "";

    const updated = await runUpdateContact(testApp, contactId, owner(), {
      role: "Senior Booker",
    });
    expectNoGraphQLErrors(updated);
    expect(updated.data?.updatePartnerContact.role).toBe("Senior Booker");

    const archived = await post<{ archivePartnerContact: ContactNode }>(
      testApp,
      ARCHIVE_CONTACT,
      { contactId },
      owner(),
    );
    expectNoGraphQLErrors(archived);
    expect(archived.data?.archivePartnerContact.status).toBe("ARCHIVED");

    const restored = await post<{ restorePartnerContact: ContactNode }>(
      testApp,
      RESTORE_CONTACT,
      { contactId },
      owner(),
    );
    expectNoGraphQLErrors(restored);
    expect(restored.data?.restorePartnerContact.status).toBe("ACTIVE");
  });

  it("setPrimaryPartnerContact clears the previous primary (only one active primary remains)", async () => {
    const first = await seedContact(testApp, {
      partnerId,
      firstName: "First",
      isPrimary: true,
      ownerUserId: fixture.owner.id,
    });
    const second = await seedContact(testApp, {
      partnerId,
      firstName: "Second",
      ownerUserId: fixture.owner.id,
    });

    const setPrimary = await post<{ setPrimaryPartnerContact: ContactNode }>(
      testApp,
      SET_PRIMARY,
      { contactId: second.id },
      owner(),
    );
    expectNoGraphQLErrors(setPrimary);
    expect(setPrimary.data?.setPrimaryPartnerContact.isPrimary).toBe(true);

    const primaries = await activePrimaryIds(testApp, partnerId);
    expect(primaries).toEqual([second.id]);
    expect(primaries).not.toContain(first.id);
  });

  it("create-as-primary clears any previous primary", async () => {
    const first = await seedContact(testApp, {
      partnerId,
      firstName: "Existing Primary",
      isPrimary: true,
      ownerUserId: fixture.owner.id,
    });

    const created = await runCreateContact(testApp, partnerId, owner(), {
      firstName: "New Primary",
      isPrimary: true,
    });
    expectNoGraphQLErrors(created);
    const newId = created.data?.createPartnerContact.id ?? "";

    const primaries = await activePrimaryIds(testApp, partnerId);
    expect(primaries).toEqual([newId]);
    expect(primaries).not.toContain(first.id);
  });

  it("updatePartnerContact isPrimary:true clears the previous primary", async () => {
    const first = await seedContact(testApp, {
      partnerId,
      firstName: "Old Primary",
      isPrimary: true,
      ownerUserId: fixture.owner.id,
    });
    const second = await seedContact(testApp, {
      partnerId,
      firstName: "Promote Me",
      ownerUserId: fixture.owner.id,
    });

    const updated = await runUpdateContact(testApp, second.id, owner(), {
      isPrimary: true,
    });
    expectNoGraphQLErrors(updated);
    expect(updated.data?.updatePartnerContact.isPrimary).toBe(true);

    const primaries = await activePrimaryIds(testApp, partnerId);
    expect(primaries).toEqual([second.id]);
    expect(primaries).not.toContain(first.id);
  });

  it("updatePartnerContact isPrimary:false demotes the current primary in the response and database", async () => {
    const primary = await seedContact(testApp, {
      partnerId,
      firstName: "Demote Me",
      isPrimary: true,
      ownerUserId: fixture.owner.id,
    });

    const updated = await runUpdateContact(testApp, primary.id, owner(), {
      isPrimary: false,
    });
    expectNoGraphQLErrors(updated);
    expect(updated.data?.updatePartnerContact.isPrimary).toBe(false);
    expect(await activePrimaryIds(testApp, partnerId)).toEqual([]);
  });

  it("archiving the primary clears is_primary and leaves the partner with zero primaries", async () => {
    const primary = await seedContact(testApp, {
      partnerId,
      firstName: "Sole Primary",
      isPrimary: true,
      ownerUserId: fixture.owner.id,
    });

    const archived = await post<{ archivePartnerContact: ContactNode }>(
      testApp,
      ARCHIVE_CONTACT,
      { contactId: primary.id },
      owner(),
    );
    expectNoGraphQLErrors(archived);
    expect(archived.data?.archivePartnerContact.isPrimary).toBe(false);

    // Zero-primary is allowed.
    expect(await activePrimaryIds(testApp, partnerId)).toEqual([]);
  });

  it("restoring a contact does NOT auto-restore primary", async () => {
    const primary = await seedContact(testApp, {
      partnerId,
      firstName: "Was Primary",
      isPrimary: true,
      ownerUserId: fixture.owner.id,
    });
    expectNoGraphQLErrors(
      await post(testApp, ARCHIVE_CONTACT, { contactId: primary.id }, owner()),
    );

    const restored = await post<{ restorePartnerContact: ContactNode }>(
      testApp,
      RESTORE_CONTACT,
      { contactId: primary.id },
      owner(),
    );
    expectNoGraphQLErrors(restored);
    expect(restored.data?.restorePartnerContact.status).toBe("ACTIVE");
    // is_primary stays false after restore — no auto-restore.
    expect(restored.data?.restorePartnerContact.isPrimary).toBe(false);
    expect(await activePrimaryIds(testApp, partnerId)).toEqual([]);
  });

  it("rejects setPrimary on an archived contact (INVALID_INPUT)", async () => {
    const contact = await seedContact(testApp, {
      partnerId,
      firstName: "Archived Soon",
      ownerUserId: fixture.owner.id,
    });
    expectNoGraphQLErrors(
      await post(testApp, ARCHIVE_CONTACT, { contactId: contact.id }, owner()),
    );
    expectGraphQLErrorCode(
      await post(testApp, SET_PRIMARY, { contactId: contact.id }, owner()),
      "INVALID_INPUT",
    );
  });

  it("rejects updatePartnerContact isPrimary:true on an archived contact (INVALID_INPUT)", async () => {
    const contact = await seedContact(testApp, {
      partnerId,
      firstName: "Archived Update Primary",
      ownerUserId: fixture.owner.id,
    });
    expectNoGraphQLErrors(
      await post(testApp, ARCHIVE_CONTACT, { contactId: contact.id }, owner()),
    );

    expectGraphQLErrorCode(
      await runUpdateContact(testApp, contact.id, owner(), { isPrimary: true }),
      "INVALID_INPUT",
    );
    expect(await activePrimaryIds(testApp, partnerId)).toEqual([]);
  });

  it("the partial unique index rejects a second concurrent active primary", async () => {
    // First primary set through the resolver (clears + sets in one transaction).
    const first = await seedContact(testApp, {
      partnerId,
      firstName: "Index First",
      isPrimary: true,
      ownerUserId: fixture.owner.id,
    });
    const second = await seedContact(testApp, {
      partnerId,
      firstName: "Index Second",
      ownerUserId: fixture.owner.id,
    });

    // Force a second active primary directly past the resolver's clear-first
    // transaction; the `partner_contacts_one_primary` partial unique index
    // must reject it.
    await expect(
      testApp
        .getDb()
        .update(partnerContacts)
        .set({ isPrimary: true })
        .where(eq(partnerContacts.id, second.id)),
    ).rejects.toThrow();

    // The original primary is untouched.
    expect(await activePrimaryIds(testApp, partnerId)).toEqual([first.id]);
  });

  it("Partner.contacts includes archived (non-deleted) contacts, ordered primary first", async () => {
    const primary = await seedContact(testApp, {
      partnerId,
      firstName: "Primary",
      isPrimary: true,
      ownerUserId: fixture.owner.id,
    });
    const active = await seedContact(testApp, {
      partnerId,
      firstName: "Active",
      ownerUserId: fixture.owner.id,
    });
    const toArchive = await seedContact(testApp, {
      partnerId,
      firstName: "Archived",
      ownerUserId: fixture.owner.id,
    });
    expectNoGraphQLErrors(
      await post(
        testApp,
        ARCHIVE_CONTACT,
        { contactId: toArchive.id },
        owner(),
      ),
    );

    const body = await post<{ partner: { contacts: ContactNode[] } | null }>(
      testApp,
      PARTNER_WITH_CONTACTS,
      { id: partnerId },
      owner(),
    );
    expectNoGraphQLErrors(body);
    const contacts = body.data?.partner?.contacts ?? [];
    const ids = contacts.map((c) => c.id);
    // Archived non-deleted contacts are included; primary is ordered first.
    expect(ids).toContain(primary.id);
    expect(ids).toContain(active.id);
    expect(ids).toContain(toArchive.id);
    expect(ids[0]).toBe(primary.id);
    expect(contacts.find((c) => c.id === toArchive.id)?.status).toBe(
      "ARCHIVED",
    );
  });
});

type ContactNode = {
  id: string;
  firstName: string;
  lastName: string | null;
  email: string | null;
  role: string | null;
  isPrimary: boolean;
  status: string;
};

const CONTACT_FIELDS = /* GraphQL */ `
  id
  firstName
  lastName
  email
  role
  isPrimary
  status
`;

const CREATE_CONTACT = /* GraphQL */ `
  mutation CreateContact($partnerId: ID!, $input: CreatePartnerContactInput!) {
    createPartnerContact(partnerId: $partnerId, input: $input) { ${CONTACT_FIELDS} }
  }
`;
const UPDATE_CONTACT = /* GraphQL */ `
  mutation UpdateContact($contactId: ID!, $input: UpdatePartnerContactInput!) {
    updatePartnerContact(contactId: $contactId, input: $input) { ${CONTACT_FIELDS} }
  }
`;
const ARCHIVE_CONTACT = /* GraphQL */ `
  mutation ArchiveContact($contactId: ID!) {
    archivePartnerContact(contactId: $contactId) { ${CONTACT_FIELDS} }
  }
`;
const RESTORE_CONTACT = /* GraphQL */ `
  mutation RestoreContact($contactId: ID!) {
    restorePartnerContact(contactId: $contactId) { ${CONTACT_FIELDS} }
  }
`;
const SET_PRIMARY = /* GraphQL */ `
  mutation SetPrimary($contactId: ID!) {
    setPrimaryPartnerContact(contactId: $contactId) { ${CONTACT_FIELDS} }
  }
`;
const PARTNER_WITH_CONTACTS = /* GraphQL */ `
  query PartnerContacts($id: ID!) {
    partner(id: $id) {
      id
      contacts { ${CONTACT_FIELDS} }
    }
  }
`;

const post = <T>(
  testApp: TestApp,
  query: string,
  variables: Record<string, unknown>,
  headers: { cookie: string },
): Promise<GraphQLBody<T>> =>
  postGraphQL<T>({ app: testApp.app, query, variables, headers });

const runCreateContact = (
  testApp: TestApp,
  partnerId: string,
  headers: { cookie: string },
  input: Record<string, unknown>,
) =>
  post<{ createPartnerContact: ContactNode }>(
    testApp,
    CREATE_CONTACT,
    { partnerId, input },
    headers,
  );

const runUpdateContact = (
  testApp: TestApp,
  contactId: string,
  headers: { cookie: string },
  input: Record<string, unknown>,
) =>
  post<{ updatePartnerContact: ContactNode }>(
    testApp,
    UPDATE_CONTACT,
    { contactId, input },
    headers,
  );

/** The ids of active, non-deleted, primary-flagged contacts for a partner. */
const activePrimaryIds = async (
  testApp: TestApp,
  partnerId: string,
): Promise<string[]> => {
  const rows = await testApp
    .getDb()
    .select({ id: partnerContacts.id })
    .from(partnerContacts)
    .where(
      and(
        eq(partnerContacts.partnerId, partnerId),
        eq(partnerContacts.isPrimary, true),
        eq(partnerContacts.status, "active"),
        isNull(partnerContacts.deletedAt),
      ),
    );
  return rows.map((r) => r.id);
};
