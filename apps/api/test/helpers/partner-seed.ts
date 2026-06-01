import type { Partner, PartnerContact } from "@runsheet/database";
import type { TestApp } from "./app";
import {
  type AuthHeaders,
  createGraphQLWorkspace,
  registerGraphQLUser,
} from "./graphql";
import { insertTestMembership } from "./workspaces";

/**
 * Repo-seeded partner fixture for the API integration suite (spec 0030).
 *
 * The standard `createGraphQLEvent` helper returns INTERNAL_SERVER_ERROR in the
 * test environment (a pre-existing 0028 billing issue), and partners are
 * workspace-scoped anyway, so only the owner + workspace are minted through
 * GraphQL: `registerGraphQLUser` mints the authed cookie and
 * `createGraphQLWorkspace` creates the Owner membership (the Owner workspace
 * role carries every `partner.*` key) plus the free `workspace_billing` row so
 * entitlement checks pass. The partner/contact GraphQL operations under test are
 * then exercised with the returned `owner.auth` cookie.
 *
 * `seedPartnerMember` adds a second user with a precise subset of `partner.*`
 * keys for permission-denial tests; `seedNonMemberOwner` returns the owner of a
 * *different* workspace (used for cross-workspace isolation).
 */

export interface PartnerWorkspaceFixture {
  owner: { id: string; auth: AuthHeaders };
  workspaceId: string;
  workspaceSlug: string;
}

/** Registers an owner and creates a workspace; returns the owner auth + ids. */
export const seedPartnerWorkspace = async (
  testApp: TestApp,
  name = "Partner WS",
): Promise<PartnerWorkspaceFixture> => {
  const owner = await registerGraphQLUser(testApp.app);
  const workspaceId = await createGraphQLWorkspace(
    testApp.app,
    owner.auth,
    name,
  );
  const workspace = await testApp.repos.workspaces.findById(workspaceId);
  if (!workspace) throw new Error("seedPartnerWorkspace: workspace missing");
  return {
    owner,
    workspaceId,
    workspaceSlug: workspace.slug,
  };
};

export interface SeededPartnerMember {
  id: string;
  auth: AuthHeaders;
  roleId: string;
}

/**
 * Registers a second user and adds them to `workspaceId` with a custom
 * workspace-scoped role holding exactly `partnerKeys`. The custom role's
 * permission set is the sole source of the member's partner permissions, so a
 * test can prove that a given mutation/query is rejected (FORBIDDEN) when its
 * required key is withheld. Pass `[]` for a member with no partner keys at all.
 */
export const seedPartnerMember = async (
  testApp: TestApp,
  args: {
    workspaceId: string;
    partnerKeys: readonly string[];
    roleName?: string;
  },
): Promise<SeededPartnerMember> => {
  const db = testApp.getDb();
  const member = await registerGraphQLUser(testApp.app);
  const role = await testApp.repos.roles.createCustom({
    workspaceId: args.workspaceId,
    scope: "workspace",
    name: args.roleName ?? `Partner Subset ${member.id.slice(0, 8)}`,
    permissions: [...args.partnerKeys],
  });
  await insertTestMembership(db, {
    workspaceId: args.workspaceId,
    userId: member.id,
    roleId: role.id,
  });
  return { id: member.id, auth: member.auth, roleId: role.id };
};

/**
 * Registers a fresh user who is the owner of a brand-new, *separate* workspace.
 * Authenticated but never a member of the fixture workspace, so the ownership
 * chain rejects their reads/writes with NOT_FOUND (anti-enumeration).
 */
export const seedNonMemberOwner = async (
  testApp: TestApp,
): Promise<PartnerWorkspaceFixture> =>
  seedPartnerWorkspace(testApp, "Other WS");

/** Inserts a partner row directly via repos (workspace-scoped). */
export const seedPartner = (
  testApp: TestApp,
  args: {
    workspaceId: string;
    name: string;
    type?: Partner["type"];
    ownerUserId?: string;
    emailDomain?: string | null;
  },
): Promise<Partner> =>
  testApp.repos.partners.create({
    workspaceId: args.workspaceId,
    name: args.name,
    type: args.type ?? "agency",
    emailDomain: args.emailDomain ?? null,
    ...(args.ownerUserId
      ? { createdByUserId: args.ownerUserId, updatedByUserId: args.ownerUserId }
      : {}),
  });

/** Inserts a partner contact row directly via repos (workspace derived from partner). */
export const seedContact = (
  testApp: TestApp,
  args: {
    partnerId: string;
    firstName: string;
    isPrimary?: boolean;
    ownerUserId?: string;
  },
): Promise<PartnerContact> =>
  testApp.repos.partnerContacts.create({
    partnerId: args.partnerId,
    firstName: args.firstName,
    ...(args.isPrimary ? { isPrimary: true } : {}),
    ...(args.ownerUserId
      ? { createdByUserId: args.ownerUserId, updatedByUserId: args.ownerUserId }
      : {}),
  });
