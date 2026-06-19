import { activityLog } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
  type AuthHeaders,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  type GraphQLBody,
  postGraphQL,
} from "@test/helpers/graphql";
import {
  type PartnerWorkspaceFixture,
  seedContact,
  seedNonMemberOwner,
  seedPartner,
  seedPartnerMember,
  seedPartnerWorkspace,
} from "@test/helpers/partner-seed";
import { and, asc, eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";
import { assertSafeActivityMetadata } from "@/core/activity/metadata";

/**
 * Partner permission + workspace-isolation + activity coverage (spec 0030
 * §Test Plan; Tasks 06/07/08). Proves: every partner/contact mutation + read
 * is rejected without its workspace-scoped key (FORBIDDEN); `Partner.contacts`
 * needs `partner.contacts.view` and `partnerActivity` needs `partner.view` +
 * `partner.activity.view`; the ownership chain (contact → partner → workspace)
 * rejects non-members with NOT_FOUND and blocks cross-workspace contact writes
 * (the `workspace_id` is always derived from the partner, never injected); and
 * the recorded activity rows carry the 7 canonical types with NO raw
 * free-text/PII metadata values.
 */

const ALL_PARTNER_KEYS = [
  "partner.view",
  "partner.create",
  "partner.update",
  "partner.archive",
  "partner.restore",
  "partner.contacts.view",
  "partner.contacts.create",
  "partner.contacts.update",
  "partner.contacts.archive",
  "partner.contacts.restore",
  "partner.activity.view",
] as const;

describeWithTestApp(
  "partner permissions + isolation + activity",
  (getTestApp) => {
    let testApp: TestApp;
    let fixture: PartnerWorkspaceFixture;
    let partnerId: string;
    let contactId: string;

    beforeEach(async () => {
      testApp = getTestApp();
      await truncateAll(testApp.getDb());
      await seedSystemData(testApp.getDb());
      fixture = await seedPartnerWorkspace(testApp);
      const partner = await seedPartner(testApp, {
        workspaceId: fixture.workspaceId,
        name: "Perm Partner",
        ownerUserId: fixture.owner.id,
      });
      partnerId = partner.id;
      const contact = await seedContact(testApp, {
        partnerId,
        firstName: "Perm Contact",
        ownerUserId: fixture.owner.id,
      });
      contactId = contact.id;
    });

    const owner = () => fixture.owner.auth;

    /** Returns all but one partner key, so the named key is the missing one. */
    const keysExcept = (missing: string): string[] =>
      ALL_PARTNER_KEYS.filter((key) => key !== missing);

    it("rejects each partner/contact mutation when its specific key is missing (FORBIDDEN)", async () => {
      type Case = {
        key: string;
        query: string;
        variables: Record<string, unknown>;
      };
      const cases: Case[] = [
        {
          key: "partner.create",
          query: CREATE_PARTNER,
          variables: {
            workspaceId: fixture.workspaceId,
            input: { name: "No Create", type: "AGENCY" },
          },
        },
        {
          key: "partner.update",
          query: UPDATE_PARTNER,
          variables: { partnerId, input: { name: "No Update" } },
        },
        {
          key: "partner.archive",
          query: ARCHIVE_PARTNER,
          variables: { partnerId },
        },
        {
          key: "partner.restore",
          query: RESTORE_PARTNER,
          variables: { partnerId },
        },
        {
          key: "partner.contacts.create",
          query: CREATE_CONTACT,
          variables: { partnerId, input: { firstName: "No Create" } },
        },
        {
          key: "partner.contacts.update",
          query: UPDATE_CONTACT,
          variables: { contactId, input: { role: "No Update" } },
        },
        {
          key: "partner.contacts.archive",
          query: ARCHIVE_CONTACT,
          variables: { contactId },
        },
        {
          key: "partner.contacts.restore",
          query: RESTORE_CONTACT,
          variables: { contactId },
        },
        {
          key: "partner.contacts.update",
          query: SET_PRIMARY,
          variables: { contactId },
        },
      ];

      for (const testCase of cases) {
        const member = await seedPartnerMember(testApp, {
          workspaceId: fixture.workspaceId,
          partnerKeys: keysExcept(testCase.key),
        });
        expectGraphQLErrorCode(
          await post(testApp, testCase.query, testCase.variables, member.auth),
          "FORBIDDEN",
        );
      }
    });

    it("rejects partners list / partner(id) without partner.view (FORBIDDEN)", async () => {
      const member = await seedPartnerMember(testApp, {
        workspaceId: fixture.workspaceId,
        partnerKeys: keysExcept("partner.view"),
      });
      expectGraphQLErrorCode(
        await post(
          testApp,
          PARTNERS,
          { workspaceId: fixture.workspaceId },
          member.auth,
        ),
        "FORBIDDEN",
      );
      expectGraphQLErrorCode(
        await post(testApp, PARTNER, { id: partnerId }, member.auth),
        "FORBIDDEN",
      );
    });

    it("gates Partner.contacts on partner.contacts.view even when partner.view is granted", async () => {
      const member = await seedPartnerMember(testApp, {
        workspaceId: fixture.workspaceId,
        partnerKeys: ["partner.view"],
      });
      // partner(id) resolves with partner.view alone.
      expectNoGraphQLErrors(
        await post(testApp, PARTNER, { id: partnerId }, member.auth),
      );
      // but the contacts field requires partner.contacts.view.
      expectGraphQLErrorCode(
        await post(
          testApp,
          PARTNER_WITH_CONTACTS,
          { id: partnerId },
          member.auth,
        ),
        "FORBIDDEN",
      );
    });

    it("gates partnerActivity on partner.view AND partner.activity.view", async () => {
      // Has partner.view but not partner.activity.view -> FORBIDDEN.
      const withoutActivity = await seedPartnerMember(testApp, {
        workspaceId: fixture.workspaceId,
        partnerKeys: ["partner.view"],
      });
      expectGraphQLErrorCode(
        await post(
          testApp,
          PARTNER_ACTIVITY,
          { partnerId },
          withoutActivity.auth,
        ),
        "FORBIDDEN",
      );

      // Has both keys -> resolves.
      const withActivity = await seedPartnerMember(testApp, {
        workspaceId: fixture.workspaceId,
        partnerKeys: ["partner.view", "partner.activity.view"],
      });
      expectNoGraphQLErrors(
        await post(testApp, PARTNER_ACTIVITY, { partnerId }, withActivity.auth),
      );
    });

    it("rejects a non-member (foreign owner) on every partner/contact operation with NOT_FOUND", async () => {
      const stranger = await seedNonMemberOwner(testApp);
      const denied: Array<[string, Record<string, unknown>]> = [
        [PARTNER, { id: partnerId }],
        [UPDATE_PARTNER, { partnerId, input: { name: "Nope" } }],
        [ARCHIVE_PARTNER, { partnerId }],
        [RESTORE_PARTNER, { partnerId }],
        [PARTNER_ACTIVITY, { partnerId }],
        [CREATE_CONTACT, { partnerId, input: { firstName: "Nope" } }],
        [UPDATE_CONTACT, { contactId, input: { role: "Nope" } }],
        [ARCHIVE_CONTACT, { contactId }],
        [RESTORE_CONTACT, { contactId }],
        [SET_PRIMARY, { contactId }],
      ];
      for (const [query, variables] of denied) {
        expectGraphQLErrorCode(
          await post(testApp, query, variables, stranger.owner.auth),
          "NOT_FOUND",
        );
      }
    });

    it("derives a contact's workspace from its partner: a member of another workspace cannot mutate it", async () => {
      // A user who is a full partner-admin in a DIFFERENT workspace must not be
      // able to touch this workspace's contact. The effective workspace comes
      // from the contact's partner, never from the caller's membership.
      const other = await seedPartnerWorkspace(testApp, "Foreign WS");
      const foreignAdmin = await seedPartnerMember(testApp, {
        workspaceId: other.workspaceId,
        partnerKeys: [...ALL_PARTNER_KEYS],
      });

      expectGraphQLErrorCode(
        await post(
          testApp,
          UPDATE_CONTACT,
          { contactId, input: { role: "Injected" } },
          foreignAdmin.auth,
        ),
        "NOT_FOUND",
      );
      expectGraphQLErrorCode(
        await post(testApp, SET_PRIMARY, { contactId }, foreignAdmin.auth),
        "NOT_FOUND",
      );
      // And a member of this workspace WITH the key can mutate it (positive control).
      const localMember = await seedPartnerMember(testApp, {
        workspaceId: fixture.workspaceId,
        partnerKeys: ["partner.contacts.update"],
      });
      expectNoGraphQLErrors(
        await post(
          testApp,
          UPDATE_CONTACT,
          { contactId, input: { role: "Allowed" } },
          localMember.auth,
        ),
      );
    });

    it("records the canonical activity types with safe, PII-free metadata", async () => {
      // Run the full partner + contact lifecycle through GraphQL with secret-ish
      // values, then assert the persisted rows carry the right types and never the
      // raw free-text values.
      const create = await runCreatePartner(
        testApp,
        fixture.workspaceId,
        owner(),
        {
          name: "Secret Partner Name",
          type: "AGENCY",
          website: "secrethost.example",
          emailDomain: "secrethost.example",
          phone: "+1 555 0000",
          notes: "Top secret partner notes",
        },
      );
      expectNoGraphQLErrors(create);
      const subjectId = create.data?.createPartner.id ?? "";

      expectNoGraphQLErrors(
        await post(
          testApp,
          UPDATE_PARTNER,
          {
            partnerId: subjectId,
            input: { name: "Renamed Secret Partner", type: "SUPPLIER" },
          },
          owner(),
        ),
      );

      const contactCreate = await post<{
        createPartnerContact: { id: string };
      }>(
        testApp,
        CREATE_CONTACT,
        {
          partnerId: subjectId,
          input: {
            firstName: "Sensitive Firstname",
            lastName: "Sensitive Lastname",
            email: "private.person@example.com",
            phone: "+1 555 1234",
            role: "Confidential Role",
            notes: "Private contact notes",
            isPrimary: true,
          },
        },
        owner(),
      );
      expectNoGraphQLErrors(contactCreate);
      const subjectContactId =
        contactCreate.data?.createPartnerContact.id ?? "";

      expectNoGraphQLErrors(
        await post(
          testApp,
          UPDATE_CONTACT,
          {
            contactId: subjectContactId,
            input: { role: "Another Secret Role" },
          },
          owner(),
        ),
      );
      // Archive then restore the contact -> archived + updated(status delta).
      expectNoGraphQLErrors(
        await post(
          testApp,
          ARCHIVE_CONTACT,
          { contactId: subjectContactId },
          owner(),
        ),
      );
      expectNoGraphQLErrors(
        await post(
          testApp,
          RESTORE_CONTACT,
          { contactId: subjectContactId },
          owner(),
        ),
      );
      // Archive then restore the partner -> archived + restored.
      expectNoGraphQLErrors(
        await post(testApp, ARCHIVE_PARTNER, { partnerId: subjectId }, owner()),
      );
      expectNoGraphQLErrors(
        await post(testApp, RESTORE_PARTNER, { partnerId: subjectId }, owner()),
      );

      const rows = await partnerActivityRows(testApp, subjectId);
      const types = rows.map((r) => r.type);
      expect(types).toContain("partner.created");
      expect(types).toContain("partner.updated");
      expect(types).toContain("partner.archived");
      expect(types).toContain("partner.restored");
      expect(types).toContain("partner_contact.created");
      expect(types).toContain("partner_contact.updated");
      expect(types).toContain("partner_contact.archived");

      // Contact restore is recorded as partner_contact.updated with a status delta.
      const restoreRow = rows.find(
        (r) =>
          r.type === "partner_contact.updated" &&
          isStatusDelta(r.metadata, "archived", "active"),
      );
      expect(restoreRow, "contact restore status delta").toBeDefined();

      const secrets = [
        "secret partner name",
        "renamed secret partner",
        "secrethost.example",
        "top secret partner notes",
        "sensitive firstname",
        "sensitive lastname",
        "@example.com",
        "private.person",
        "confidential role",
        "another secret role",
        "private contact notes",
        "+1 555",
      ];
      for (const row of rows) {
        // No denied KEY (token/hash/secret/url/...).
        expect(() => assertSafeActivityMetadata(row.metadata)).not.toThrow();
        const values = stringValues(row.metadata).join(" ");
        for (const secret of secrets) {
          expect(
            values,
            `${row.type} metadata leaked "${secret}"`,
          ).not.toContain(secret);
        }
        // Free-text changes are recorded only as `{ changed: true }` markers.
        const meta = (row.metadata ?? {}) as Record<string, unknown>;
        for (const field of ["name", "email", "phone", "notes", "role"]) {
          const entry = meta[field];
          if (entry !== undefined) {
            expect(entry).toEqual({ changed: true });
          }
        }
      }
    });
  },
);

const CREATE_PARTNER = /* GraphQL */ `
  mutation Create($workspaceId: ID!, $input: CreatePartnerInput!) {
    createPartner(workspaceId: $workspaceId, input: $input) { id }
  }
`;
const UPDATE_PARTNER = /* GraphQL */ `
  mutation Update($partnerId: ID!, $input: UpdatePartnerInput!) {
    updatePartner(partnerId: $partnerId, input: $input) { id }
  }
`;
const ARCHIVE_PARTNER = /* GraphQL */ `
  mutation Archive($partnerId: ID!) { archivePartner(partnerId: $partnerId) { id } }
`;
const RESTORE_PARTNER = /* GraphQL */ `
  mutation Restore($partnerId: ID!) { restorePartner(partnerId: $partnerId) { id } }
`;
const CREATE_CONTACT = /* GraphQL */ `
  mutation CreateContact($partnerId: ID!, $input: CreatePartnerContactInput!) {
    createPartnerContact(partnerId: $partnerId, input: $input) { id }
  }
`;
const UPDATE_CONTACT = /* GraphQL */ `
  mutation UpdateContact($contactId: ID!, $input: UpdatePartnerContactInput!) {
    updatePartnerContact(contactId: $contactId, input: $input) { id }
  }
`;
const ARCHIVE_CONTACT = /* GraphQL */ `
  mutation ArchiveContact($contactId: ID!) {
    archivePartnerContact(contactId: $contactId) { id }
  }
`;
const RESTORE_CONTACT = /* GraphQL */ `
  mutation RestoreContact($contactId: ID!) {
    restorePartnerContact(contactId: $contactId) { id }
  }
`;
const SET_PRIMARY = /* GraphQL */ `
  mutation SetPrimary($contactId: ID!) {
    setPrimaryPartnerContact(contactId: $contactId) { id }
  }
`;
const PARTNER = /* GraphQL */ `
  query Partner($id: ID!) { partner(id: $id) { id } }
`;
const PARTNER_WITH_CONTACTS = /* GraphQL */ `
  query PartnerContacts($id: ID!) { partner(id: $id) { id contacts { id } } }
`;
const PARTNERS = /* GraphQL */ `
  query Partners($workspaceId: ID!) {
    partners(workspaceId: $workspaceId) { id }
  }
`;
const PARTNER_ACTIVITY = /* GraphQL */ `
  query PartnerActivity($partnerId: ID!) {
    partnerActivity(partnerId: $partnerId, first: 25) { totalCount }
  }
`;

const post = <T>(
  testApp: TestApp,
  query: string,
  variables: Record<string, unknown>,
  headers: AuthHeaders,
): Promise<GraphQLBody<T>> =>
  postGraphQL<T>({ app: testApp.app, query, variables, headers });

const runCreatePartner = (
  testApp: TestApp,
  workspaceId: string,
  headers: AuthHeaders,
  input: Record<string, unknown>,
) =>
  post<{ createPartner: { id: string } }>(
    testApp,
    CREATE_PARTNER,
    { workspaceId, input },
    headers,
  );

const partnerActivityRows = (testApp: TestApp, partnerId: string) =>
  testApp
    .getDb()
    .select()
    .from(activityLog)
    .where(
      and(
        eq(activityLog.targetType, "partner"),
        eq(activityLog.targetId, partnerId),
      ),
    )
    .orderBy(asc(activityLog.createdAt));

// Collects every string VALUE in metadata (lowercased) so a test can assert raw
// free-text/PII never appears. Marker KEYS like `name`/`email` are allowed.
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

const isStatusDelta = (
  metadata: unknown,
  from: string,
  to: string,
): boolean => {
  if (!metadata || typeof metadata !== "object") return false;
  const status = (metadata as Record<string, unknown>).status;
  if (!status || typeof status !== "object") return false;
  const delta = status as Record<string, unknown>;
  return delta.from === from && delta.to === to;
};
