import { hashInvitationToken, normalizeEmail } from "@runsheet/auth/hashing";
import type { Db } from "@runsheet/database";
import { workspaceInvitations } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
  createGraphQLWorkspace,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { getSystemRole } from "@test/helpers/workspaces";
import { beforeEach, expect, it } from "vitest";
import { env } from "@/app/config";

const INVITATION_BY_TOKEN = /* GraphQL */ `
  query I($token: String!) {
    invitationByToken(token: $token) {
      id
      email
      status
      expiresAt
      workspace { id name slug }
      invitedBy { id firstName lastName }
      role { id name }
    }
  }
`;

const seedInvitation = async (
  db: Db,
  args: {
    workspaceId: string;
    email: string;
    roleId: string;
    invitedBy: string;
    rawToken: string;
  },
) => {
  await db.insert(workspaceInvitations).values({
    workspaceId: args.workspaceId,
    email: normalizeEmail(args.email),
    roleId: args.roleId,
    invitedBy: args.invitedBy,
    tokenHash: hashInvitationToken(args.rawToken, env.TOKEN_SECRET),
    expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
  });
};

describeWithTestApp("invitationByToken", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("returns the preview for a valid token", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    await seedInvitation(db, {
      workspaceId: wsId,
      email: "Invitee@example.com",
      roleId: viewerRole.id,
      invitedBy: owner.id,
      rawToken: "preview-token-1234567890",
    });

    const body = await postGraphQL<{
      invitationByToken: {
        id: string;
        email: string;
        status: string;
        workspace: { id: string; slug: string };
        invitedBy: { firstName: string | null };
        role: { id: string };
      } | null;
    }>({
      app: testApp.app,
      query: INVITATION_BY_TOKEN,
      variables: { token: "preview-token-1234567890" },
    });

    expectNoGraphQLErrors(body);
    const preview = body.data?.invitationByToken;
    expect(preview?.status).toBe("PENDING");
    expect(preview?.email).toBe("invitee@example.com");
    expect(preview?.workspace.id).toBe(wsId);
    expect(preview?.role.id).toBe(viewerRole.id);
  });

  it("returns null for an unknown token", async () => {
    const body = await postGraphQL<{ invitationByToken: unknown }>({
      app: testApp.app,
      query: INVITATION_BY_TOKEN,
      variables: { token: "unknown-token-1234567890" },
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.invitationByToken).toBeNull();
  });

  it("never echoes the raw token or its hash in the response body", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const rawToken = "secret-preview-token-123";
    await seedInvitation(db, {
      workspaceId: wsId,
      email: "x@example.com",
      roleId: viewerRole.id,
      invitedBy: owner.id,
      rawToken,
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: INVITATION_BY_TOKEN,
      variables: { token: rawToken },
    });
    const serialized = JSON.stringify(body);
    expect(serialized).not.toMatch(/secret-preview-token/);
    expect(serialized).not.toMatch(/tokenHash/i);
    expect(serialized).not.toMatch(
      hashInvitationToken(rawToken, env.TOKEN_SECRET),
    );
  });

  it("rejects queries that try to select admin-only fields (acceptedAt) via the preview type", async () => {
    const body = await postGraphQL<{ invitationByToken: unknown }>({
      app: testApp.app,
      query: /* GraphQL */ `
        query Bad($token: String!) {
          invitationByToken(token: $token) { id acceptedAt }
        }
      `,
      variables: { token: "anything" },
    });
    expect(body.errors).toBeDefined();
    expect(body.errors?.[0]?.message ?? "").toMatch(/acceptedAt/);
  });
});
