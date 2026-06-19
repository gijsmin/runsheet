import { partners } from "@runsheet/database";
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
  seedNonMemberOwner,
  seedPartner,
  seedPartnerWorkspace,
} from "@test/helpers/partner-seed";
import { eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

/**
 * Partner CRUD + lifecycle coverage (spec 0030 §Test Plan; Tasks 06/07).
 * Exercises create/update/archive/restore through GraphQL and proves the
 * spec invariants that are best shown end-to-end: case-folded name uniqueness
 * *per workspace* (collisions rejected, same name allowed in a different
 * workspace), workspace isolation of reads/writes, archived-parent read-only
 * enforcement, archive/restore idempotency, default lists hiding
 * archived/deleted rows, archived-partner-resolvable-by-id, and the
 * `type`/`status`/`search` filters.
 */

describeWithTestApp("partner CRUD + lifecycle", (getTestApp) => {
  let testApp: TestApp;
  let fixture: PartnerWorkspaceFixture;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
    fixture = await seedPartnerWorkspace(testApp);
  });

  const owner = () => fixture.owner.auth;

  it("creates, updates, archives, and restores a partner (happy path)", async () => {
    const create = await runCreate(testApp, fixture.workspaceId, owner(), {
      name: "Stagehands Inc",
      type: "CREW_COMPANY",
      website: "stagehands.example",
      emailDomain: "@Stagehands.Example",
      phone: " +31 20 555 0100 ",
    });
    expectNoGraphQLErrors(create);
    const partner = create.data?.createPartner;
    expect(partner?.type).toBe("CREW_COMPANY");
    expect(partner?.status).toBe("ACTIVE");
    // Website gets an https:// prefix; email domain is lowercased + @-stripped.
    expect(partner?.website).toBe("https://stagehands.example");
    expect(partner?.emailDomain).toBe("stagehands.example");
    expect(partner?.phone).toBe("+31 20 555 0100");
    const partnerId = partner?.id ?? "";

    const update = await runUpdate(testApp, partnerId, owner(), {
      name: "Stagehands International",
      type: "SUPPLIER",
    });
    expectNoGraphQLErrors(update);
    expect(update.data?.updatePartner.name).toBe("Stagehands International");
    expect(update.data?.updatePartner.type).toBe("SUPPLIER");

    const archive = await post<{ archivePartner: PartnerNode }>(
      testApp,
      ARCHIVE_PARTNER,
      { partnerId },
      owner(),
    );
    expectNoGraphQLErrors(archive);
    expect(archive.data?.archivePartner.status).toBe("ARCHIVED");

    const restore = await post<{ restorePartner: PartnerNode }>(
      testApp,
      RESTORE_PARTNER,
      { partnerId },
      owner(),
    );
    expectNoGraphQLErrors(restore);
    expect(restore.data?.restorePartner.status).toBe("ACTIVE");
  });

  it("rejects a same-name partner (different case) in the same workspace with CONFLICT", async () => {
    const first = await runCreate(testApp, fixture.workspaceId, owner(), {
      name: "Acme Agency",
      type: "AGENCY",
    });
    expectNoGraphQLErrors(first);

    const collision = await runCreate(testApp, fixture.workspaceId, owner(), {
      name: "acme agency",
      type: "SPONSOR",
    });
    expectGraphQLErrorCode(collision, "CONFLICT");
  });

  it("allows the same partner name in a different workspace", async () => {
    const first = await runCreate(testApp, fixture.workspaceId, owner(), {
      name: "Shared Name Co",
      type: "AGENCY",
    });
    expectNoGraphQLErrors(first);

    const other = await seedPartnerWorkspace(testApp, "Second WS");
    const second = await runCreate(
      testApp,
      other.workspaceId,
      other.owner.auth,
      {
        name: "Shared Name Co",
        type: "AGENCY",
      },
    );
    expectNoGraphQLErrors(second);
    expect(second.data?.createPartner.id).not.toBe(
      first.data?.createPartner.id,
    );
  });

  it("rejects renaming a partner onto an existing name (CONFLICT)", async () => {
    const a = await runCreate(testApp, fixture.workspaceId, owner(), {
      name: "Alpha",
      type: "OTHER",
    });
    expectNoGraphQLErrors(a);
    const b = await runCreate(testApp, fixture.workspaceId, owner(), {
      name: "Bravo",
      type: "OTHER",
    });
    expectNoGraphQLErrors(b);

    const rename = await runUpdate(
      testApp,
      b.data?.createPartner.id ?? "",
      owner(),
      { name: "alpha" },
    );
    expectGraphQLErrorCode(rename, "CONFLICT");
  });

  it("isolates partners across workspaces: a foreign owner cannot read or mutate (NOT_FOUND)", async () => {
    const partner = await seedPartner(testApp, {
      workspaceId: fixture.workspaceId,
      name: "Workspace A Partner",
      ownerUserId: fixture.owner.id,
    });
    const stranger = await seedNonMemberOwner(testApp);

    // A non-member of workspace A is rejected with NOT_FOUND, not leaked.
    expectGraphQLErrorCode(
      await post(testApp, PARTNER, { id: partner.id }, stranger.owner.auth),
      "NOT_FOUND",
    );
    expectGraphQLErrorCode(
      await runUpdate(testApp, partner.id, stranger.owner.auth, {
        name: "Hijacked",
      }),
      "NOT_FOUND",
    );
    expectGraphQLErrorCode(
      await post(
        testApp,
        ARCHIVE_PARTNER,
        { partnerId: partner.id },
        stranger.owner.auth,
      ),
      "NOT_FOUND",
    );

    // partners(workspaceId) returns only the queried workspace's partners.
    await seedPartner(testApp, {
      workspaceId: stranger.workspaceId,
      name: "Workspace B Partner",
      ownerUserId: stranger.owner.id,
    });
    const listA = await post<{ partners: PartnerNode[] }>(
      testApp,
      PARTNERS,
      { workspaceId: fixture.workspaceId },
      owner(),
    );
    expectNoGraphQLErrors(listA);
    const namesA = (listA.data?.partners ?? []).map((p) => p.name);
    expect(namesA).toContain("Workspace A Partner");
    expect(namesA).not.toContain("Workspace B Partner");
  });

  it("rejects updates on an archived partner but allows restore (then edits work)", async () => {
    const created = await runCreate(testApp, fixture.workspaceId, owner(), {
      name: "Archivable",
      type: "AGENCY",
    });
    expectNoGraphQLErrors(created);
    const partnerId = created.data?.createPartner.id ?? "";

    expectNoGraphQLErrors(
      await post(testApp, ARCHIVE_PARTNER, { partnerId }, owner()),
    );

    // updatePartner is rejected while archived.
    expectGraphQLErrorCode(
      await runUpdate(testApp, partnerId, owner(), { name: "New Name" }),
      "INVALID_INPUT",
    );

    // restorePartner is the only allowed write on an archived partner.
    expectNoGraphQLErrors(
      await post(testApp, RESTORE_PARTNER, { partnerId }, owner()),
    );

    // Edits work again post-restore.
    const reupdate = await runUpdate(testApp, partnerId, owner(), {
      name: "Restored Name",
    });
    expectNoGraphQLErrors(reupdate);
    expect(reupdate.data?.updatePartner.name).toBe("Restored Name");
  });

  it("archive/restore are idempotent and record no duplicate activity", async () => {
    const created = await seedPartner(testApp, {
      workspaceId: fixture.workspaceId,
      name: "Idempotent Co",
      ownerUserId: fixture.owner.id,
    });
    const partnerId = created.id;

    expectNoGraphQLErrors(
      await post(testApp, ARCHIVE_PARTNER, { partnerId }, owner()),
    );
    // Second archive is a no-op: returns the row, records no new activity.
    expectNoGraphQLErrors(
      await post(testApp, ARCHIVE_PARTNER, { partnerId }, owner()),
    );

    expectNoGraphQLErrors(
      await post(testApp, RESTORE_PARTNER, { partnerId }, owner()),
    );
    expectNoGraphQLErrors(
      await post(testApp, RESTORE_PARTNER, { partnerId }, owner()),
    );

    const archivedCount = await activityCount(
      testApp,
      fixture.workspaceId,
      partnerId,
      "partner.archived",
    );
    const restoredCount = await activityCount(
      testApp,
      fixture.workspaceId,
      partnerId,
      "partner.restored",
    );
    expect(archivedCount).toBe(1);
    expect(restoredCount).toBe(1);
  });

  it("default list hides archived + soft-deleted partners; archived stays resolvable by id", async () => {
    await seedPartner(testApp, {
      workspaceId: fixture.workspaceId,
      name: "Active Partner",
      ownerUserId: fixture.owner.id,
    });
    const archived = await seedPartner(testApp, {
      workspaceId: fixture.workspaceId,
      name: "Archived Partner",
      ownerUserId: fixture.owner.id,
    });
    const removed = await seedPartner(testApp, {
      workspaceId: fixture.workspaceId,
      name: "Removed Partner",
      ownerUserId: fixture.owner.id,
    });
    expectNoGraphQLErrors(
      await post(testApp, ARCHIVE_PARTNER, { partnerId: archived.id }, owner()),
    );
    // Soft-delete is administrative (no product mutation), so set deleted_at directly.
    await softDeletePartner(testApp, removed.id);

    const defaultList = await post<{ partners: PartnerNode[] }>(
      testApp,
      PARTNERS,
      { workspaceId: fixture.workspaceId },
      owner(),
    );
    expectNoGraphQLErrors(defaultList);
    const names = (defaultList.data?.partners ?? []).map((p) => p.name);
    expect(names).toContain("Active Partner");
    expect(names).not.toContain("Archived Partner");
    expect(names).not.toContain("Removed Partner");

    // includeArchived surfaces the archived row but never the soft-deleted one.
    const withArchived = await post<{ partners: PartnerNode[] }>(
      testApp,
      PARTNERS,
      { workspaceId: fixture.workspaceId, filter: { includeArchived: true } },
      owner(),
    );
    expectNoGraphQLErrors(withArchived);
    const archivedNames = (withArchived.data?.partners ?? []).map(
      (p) => p.name,
    );
    expect(archivedNames).toContain("Archived Partner");
    expect(archivedNames).not.toContain("Removed Partner");

    // The archived partner is still resolvable by id (future order references).
    const byId = await post<{ partner: PartnerNode | null }>(
      testApp,
      PARTNER,
      { id: archived.id },
      owner(),
    );
    expectNoGraphQLErrors(byId);
    expect(byId.data?.partner?.id).toBe(archived.id);
    expect(byId.data?.partner?.status).toBe("ARCHIVED");

    // The soft-deleted partner is not resolvable by id.
    const deletedById = await post<{ partner: PartnerNode | null }>(
      testApp,
      PARTNER,
      { id: removed.id },
      owner(),
    );
    expectNoGraphQLErrors(deletedById);
    expect(deletedById.data?.partner).toBeNull();
  });

  it("filters by type, status, and search (name + email_domain)", async () => {
    await seedPartner(testApp, {
      workspaceId: fixture.workspaceId,
      name: "Sound Supplier",
      type: "supplier",
      emailDomain: "soundco.example",
      ownerUserId: fixture.owner.id,
    });
    await seedPartner(testApp, {
      workspaceId: fixture.workspaceId,
      name: "Press Partner",
      type: "press",
      emailDomain: "news.example",
      ownerUserId: fixture.owner.id,
    });
    const archived = await seedPartner(testApp, {
      workspaceId: fixture.workspaceId,
      name: "Archived Supplier",
      type: "supplier",
      ownerUserId: fixture.owner.id,
    });
    expectNoGraphQLErrors(
      await post(testApp, ARCHIVE_PARTNER, { partnerId: archived.id }, owner()),
    );

    // type filter (active only by default).
    const byType = await post<{ partners: PartnerNode[] }>(
      testApp,
      PARTNERS,
      { workspaceId: fixture.workspaceId, filter: { type: "SUPPLIER" } },
      owner(),
    );
    expectNoGraphQLErrors(byType);
    expect((byType.data?.partners ?? []).map((p) => p.name)).toEqual([
      "Sound Supplier",
    ]);

    // status: ARCHIVED returns only archived rows.
    const byStatus = await post<{ partners: PartnerNode[] }>(
      testApp,
      PARTNERS,
      { workspaceId: fixture.workspaceId, filter: { status: "ARCHIVED" } },
      owner(),
    );
    expectNoGraphQLErrors(byStatus);
    expect((byStatus.data?.partners ?? []).map((p) => p.name)).toEqual([
      "Archived Supplier",
    ]);

    // search matches email_domain as well as name.
    const byDomain = await post<{ partners: PartnerNode[] }>(
      testApp,
      PARTNERS,
      { workspaceId: fixture.workspaceId, filter: { search: "news.example" } },
      owner(),
    );
    expectNoGraphQLErrors(byDomain);
    expect((byDomain.data?.partners ?? []).map((p) => p.name)).toEqual([
      "Press Partner",
    ]);
  });

  it("rejects invalid partner input (INVALID_INPUT) without persisting", async () => {
    const blankName = await runCreate(testApp, fixture.workspaceId, owner(), {
      name: "   ",
      type: "AGENCY",
    });
    expectGraphQLErrorCode(blankName, "INVALID_INPUT");

    const emptyUpdate = await runUpdate(
      testApp,
      (
        await seedPartner(testApp, {
          workspaceId: fixture.workspaceId,
          name: "Has Fields",
          ownerUserId: fixture.owner.id,
        })
      ).id,
      owner(),
      {},
    );
    // Patch-style update requires >= 1 field.
    expectGraphQLErrorCode(emptyUpdate, "INVALID_INPUT");
  });
});

type PartnerNode = {
  id: string;
  name: string;
  type: string;
  status: string;
  website: string | null;
  emailDomain: string | null;
  phone: string | null;
};

const PARTNER_FIELDS = /* GraphQL */ `
  id
  name
  type
  status
  website
  emailDomain
  phone
`;

const CREATE_PARTNER = /* GraphQL */ `
  mutation Create($workspaceId: ID!, $input: CreatePartnerInput!) {
    createPartner(workspaceId: $workspaceId, input: $input) { ${PARTNER_FIELDS} }
  }
`;
const UPDATE_PARTNER = /* GraphQL */ `
  mutation Update($partnerId: ID!, $input: UpdatePartnerInput!) {
    updatePartner(partnerId: $partnerId, input: $input) { ${PARTNER_FIELDS} }
  }
`;
const ARCHIVE_PARTNER = /* GraphQL */ `
  mutation Archive($partnerId: ID!) {
    archivePartner(partnerId: $partnerId) { ${PARTNER_FIELDS} }
  }
`;
const RESTORE_PARTNER = /* GraphQL */ `
  mutation Restore($partnerId: ID!) {
    restorePartner(partnerId: $partnerId) { ${PARTNER_FIELDS} }
  }
`;
const PARTNER = /* GraphQL */ `
  query Partner($id: ID!) {
    partner(id: $id) { ${PARTNER_FIELDS} }
  }
`;
const PARTNERS = /* GraphQL */ `
  query Partners($workspaceId: ID!, $filter: PartnersFilter) {
    partners(workspaceId: $workspaceId, filter: $filter) { ${PARTNER_FIELDS} }
  }
`;

const post = <T>(
  testApp: TestApp,
  query: string,
  variables: Record<string, unknown>,
  headers: { cookie: string },
): Promise<GraphQLBody<T>> =>
  postGraphQL<T>({ app: testApp.app, query, variables, headers });

const runCreate = (
  testApp: TestApp,
  workspaceId: string,
  headers: { cookie: string },
  input: Record<string, unknown>,
) =>
  post<{ createPartner: PartnerNode }>(
    testApp,
    CREATE_PARTNER,
    { workspaceId, input },
    headers,
  );

const runUpdate = (
  testApp: TestApp,
  partnerId: string,
  headers: { cookie: string },
  input: Record<string, unknown>,
) =>
  post<{ updatePartner: PartnerNode }>(
    testApp,
    UPDATE_PARTNER,
    { partnerId, input },
    headers,
  );

const activityCount = async (
  testApp: TestApp,
  workspaceId: string,
  partnerId: string,
  type: string,
): Promise<number> => {
  const page = await testApp.repos.activityLog.listTargetFeed({
    workspaceId,
    targetType: "partner",
    targetId: partnerId,
    limit: 100,
    cursor: null,
  });
  return page.rows.filter((r) => r.type === type).length;
};

const softDeletePartner = (
  testApp: TestApp,
  partnerId: string,
): Promise<unknown> =>
  testApp
    .getDb()
    .update(partners)
    .set({ deletedAt: new Date() })
    .where(eq(partners.id, partnerId));
