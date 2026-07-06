import { activityLog } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
  createActiveGraphQLEvent,
  createGraphQLEvent,
  insertTestEventMembership,
} from "@test/helpers/events";
import {
  type AuthHeaders,
  createGraphQLWorkspace,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { createInMemoryStorageProvider, pngBytes } from "@test/helpers/storage";
import { getSystemRole, insertTestMembership } from "@test/helpers/workspaces";
import { and, eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

const storage = createInMemoryStorageProvider();

const CREATE_FILE_UPLOAD = /* GraphQL */ `
  mutation CFU($input: CreateFileUploadInput!) {
    createFileUpload(input: $input) {
      file { id }
      headers { name value }
    }
  }
`;

const COMPLETE_FILE_UPLOAD = /* GraphQL */ `
  mutation Complete($fileId: ID!) {
    completeFileUpload(fileId: $fileId) { id status }
  }
`;

const SET_WORKSPACE_LOGO = /* GraphQL */ `
  mutation SetLogo($workspaceId: ID!, $fileId: ID) {
    setWorkspaceLogo(workspaceId: $workspaceId, fileId: $fileId) {
      id
      logo { id url }
    }
  }
`;

const DELETE_FILE = /* GraphQL */ `
  mutation DeleteFile($fileId: ID!) {
    deleteFile(fileId: $fileId) { id deletedAt }
  }
`;

const DEACTIVATE_WORKSPACE = /* GraphQL */ `
  mutation DeactivateWorkspace($workspaceId: ID!) {
    deactivateWorkspace(workspaceId: $workspaceId) {
      workspace { id }
    }
  }
`;

const FILE_QUERY = /* GraphQL */ `
  query File($id: ID!) {
    file(id: $id) { id status url }
  }
`;

const SET_EVENT_IMAGE = /* GraphQL */ `
  mutation SetEventImage($eventId: ID!, $fileId: ID) {
    setEventImage(eventId: $eventId, fileId: $fileId) {
      id
      image { id }
    }
  }
`;

const ARCHIVE_EVENT = /* GraphQL */ `
  mutation ArchiveEvent($eventId: ID!) {
    archiveEvent(eventId: $eventId) { id status }
  }
`;

type UploadHeader = { name: string; value: string };
type CreateUploadBody = {
  createFileUpload: {
    file: { id: string };
    headers: UploadHeader[];
  };
};

describeWithTestApp(
  "file link and delete flow",
  (getTestApp) => {
    let testApp: TestApp;

    beforeEach(async () => {
      testApp = getTestApp();
      storage.clear();
      await truncateAll(testApp.getDb());
      await seedSystemData(testApp.getDb());
    });

    it("links a workspace logo, exposes a signed read URL, and records link activity", async () => {
      const me = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
      const fileId = await createUploadedFile(testApp, me.auth, {
        kind: "WORKSPACE_LOGO",
        workspaceId,
      });

      const linkBody = await postGraphQL<{
        setWorkspaceLogo: { logo: { id: string; url: string | null } | null };
      }>({
        app: testApp.app,
        query: SET_WORKSPACE_LOGO,
        variables: { workspaceId, fileId },
        headers: me.auth,
      });

      expectNoGraphQLErrors(linkBody);
      expect(linkBody.data?.setWorkspaceLogo.logo?.id).toBe(fileId);
      expect(linkBody.data?.setWorkspaceLogo.logo?.url).toContain(
        "https://files.test/",
      );

      const fileBody = await postGraphQL<{
        file: { id: string; status: string; url: string | null } | null;
      }>({
        app: testApp.app,
        query: FILE_QUERY,
        variables: { id: fileId },
        headers: me.auth,
      });
      expectNoGraphQLErrors(fileBody);
      expect(fileBody.data?.file?.url).toContain("https://files.test/");

      const activities = await testApp
        .getDb()
        .select()
        .from(activityLog)
        .where(
          and(
            eq(activityLog.workspaceId, workspaceId),
            eq(activityLog.type, "file.linked"),
          ),
        );
      expect(activities).toHaveLength(1);
      expect(JSON.stringify(activities[0]?.metadata)).not.toContain("storage");
    });

    it("rejects pending, wrong-scope, and cross-user logo links", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const other = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
      const otherWorkspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Other",
      );
      const pendingId = await createPendingFile(testApp, owner.auth, {
        kind: "WORKSPACE_LOGO",
        workspaceId,
      });
      const otherScopeId = await createUploadedFile(testApp, owner.auth, {
        kind: "WORKSPACE_LOGO",
        workspaceId: otherWorkspaceId,
      });
      // `other` must be a workspace member with workspace.update to upload a
      // logo here (non-members get NOT_FOUND, viewers get FORBIDDEN); the
      // assertion below still rejects owner reusing another user's file.
      const adminRole = await getSystemRole(
        testApp.getDb(),
        "workspace",
        "admin",
      );
      await insertTestMembership(testApp.getDb(), {
        workspaceId,
        userId: other.id,
        roleId: adminRole.id,
      });
      const otherUploaderId = await createUploadedFile(testApp, other.auth, {
        kind: "WORKSPACE_LOGO",
        workspaceId,
      });

      expectGraphQLErrorCode(
        await setLogo(testApp, owner.auth, workspaceId, pendingId),
        "FILE_NOT_UPLOADED",
      );
      expectGraphQLErrorCode(
        await setLogo(testApp, owner.auth, workspaceId, otherScopeId),
        "FORBIDDEN",
      );
      expectGraphQLErrorCode(
        await setLogo(testApp, owner.auth, workspaceId, otherUploaderId),
        "FORBIDDEN",
      );
    });

    it("records event image add/change/remove companion activity", async () => {
      const me = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
      const eventId = await createEvent(testApp, me.auth, workspaceId);
      const firstFileId = await createUploadedFile(testApp, me.auth, {
        kind: "EVENT_IMAGE",
        eventId,
      });
      const secondFileId = await createUploadedFile(testApp, me.auth, {
        kind: "EVENT_IMAGE",
        eventId,
      });

      expectNoGraphQLErrors(
        await setEventImage(testApp, me.auth, eventId, firstFileId),
      );
      expectNoGraphQLErrors(
        await setEventImage(testApp, me.auth, eventId, secondFileId),
      );
      expectNoGraphQLErrors(
        await setEventImage(testApp, me.auth, eventId, null),
      );

      const activities = await testApp
        .getDb()
        .select({ type: activityLog.type })
        .from(activityLog)
        .where(eq(activityLog.eventId, eventId));
      expect(activities.map((row) => row.type)).toEqual(
        expect.arrayContaining([
          "event.image_added",
          "event.image_changed",
          "event.image_removed",
        ]),
      );
    });

    it("lets event viewers resolve uploaded template media previews", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const viewer = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
      const eventId = await createEvent(testApp, owner.auth, workspaceId);
      const fileId = await createUploadedFile(testApp, owner.auth, {
        kind: "TEMPLATE_MEDIA",
        eventId,
      });
      const workspaceViewer = await getSystemRole(
        testApp.getDb(),
        "workspace",
        "viewer",
      );
      const eventViewer = await getSystemRole(
        testApp.getDb(),
        "event",
        "viewer",
      );
      const membership = await insertTestMembership(testApp.getDb(), {
        workspaceId,
        userId: viewer.id,
        roleId: workspaceViewer.id,
      });
      await insertTestEventMembership(testApp.getDb(), {
        workspaceId,
        eventId,
        workspaceMembershipId: membership.id,
        roleId: eventViewer.id,
      });

      const fileBody = await postGraphQL<{
        file: { id: string; status: string; url: string | null } | null;
      }>({
        app: testApp.app,
        query: FILE_QUERY,
        variables: { id: fileId },
        headers: viewer.auth,
      });

      expectNoGraphQLErrors(fileBody);
      expect(fileBody.data?.file?.id).toBe(fileId);
      expect(fileBody.data?.file?.url).toContain("https://files.test/");
    });

    it("does not expose uploaded template media to users without event view", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const stranger = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
      const eventId = await createEvent(testApp, owner.auth, workspaceId);
      const fileId = await createUploadedFile(testApp, owner.auth, {
        kind: "TEMPLATE_MEDIA",
        eventId,
      });

      const fileBody = await postGraphQL<{
        file: { id: string; status: string; url: string | null } | null;
      }>({
        app: testApp.app,
        query: FILE_QUERY,
        variables: { id: fileId },
        headers: stranger.auth,
      });

      expectNoGraphQLErrors(fileBody);
      expect(fileBody.data?.file).toBeNull();
    });

    it("lets the uploader delete an unlinked event image after the event is archived", async () => {
      const me = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
      const { id: eventId } = await createActiveGraphQLEvent(
        testApp.app,
        me.auth,
        { workspaceId },
      );
      const fileId = await createUploadedFile(testApp, me.auth, {
        kind: "EVENT_IMAGE",
        eventId,
      });

      const archive = await postGraphQL({
        app: testApp.app,
        query: ARCHIVE_EVENT,
        variables: { eventId },
        headers: me.auth,
      });
      expectNoGraphQLErrors(archive);

      // WP-09: the uploader authorizes before any editability check, so they can
      // still clean up their own unlinked event image once the event is archived.
      const deleteBody = await deleteFile(testApp, me.auth, fileId);
      expectNoGraphQLErrors(deleteBody);
      expect(deleteBody.data?.deleteFile.deletedAt).not.toBeNull();
    });

    it("rejects deleting linked files and terminally deletes unlinked files", async () => {
      const me = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
      const fileId = await createUploadedFile(testApp, me.auth, {
        kind: "WORKSPACE_LOGO",
        workspaceId,
      });
      expectNoGraphQLErrors(
        await setLogo(testApp, me.auth, workspaceId, fileId),
      );

      expectGraphQLErrorCode(
        await deleteFile(testApp, me.auth, fileId),
        "FILE_STILL_LINKED",
      );
      expectNoGraphQLErrors(await setLogo(testApp, me.auth, workspaceId, null));

      const deleteBody = await deleteFile(testApp, me.auth, fileId);
      expectNoGraphQLErrors(deleteBody);
      expect(deleteBody.data?.deleteFile.deletedAt).not.toBeNull();
      const row = await testApp.repos.files.findById(fileId);
      expect(row?.storageDeletedAt).not.toBeNull();
      expect(storage.getObject(row?.storageKey ?? "")).toBeUndefined();

      expectGraphQLErrorCode(
        await deleteFile(testApp, me.auth, fileId),
        "FILE_ALREADY_DELETED",
      );
    });

    it("keeps product delete successful when storage deletion fails", async () => {
      const me = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
      const fileId = await createUploadedFile(testApp, me.auth, {
        kind: "WORKSPACE_LOGO",
        workspaceId,
      });
      const row = await testApp.repos.files.findById(fileId);
      if (!row) throw new Error("file row missing");
      storage.failDeleteForKey(row.storageKey);

      const deleteBody = await deleteFile(testApp, me.auth, fileId);
      expectNoGraphQLErrors(deleteBody);
      const deleted = await testApp.repos.files.findById(fileId);
      expect(deleted?.deletedAt).not.toBeNull();
      expect(deleted?.storageDeletedAt).toBeNull();
    });

    it("hides and rejects workspace-owned files after workspace deactivation", async () => {
      const me = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
      const fileId = await createUploadedFile(testApp, me.auth, {
        kind: "WORKSPACE_LOGO",
        workspaceId,
      });

      expectNoGraphQLErrors(
        await deactivateWorkspace(testApp, me.auth, workspaceId),
      );

      const fileBody = await postGraphQL<{
        file: { id: string; status: string; url: string | null } | null;
      }>({
        app: testApp.app,
        query: FILE_QUERY,
        variables: { id: fileId },
        headers: me.auth,
      });
      expectNoGraphQLErrors(fileBody);
      expect(fileBody.data?.file).toBeNull();
      expectGraphQLErrorCode(
        await deleteFile(testApp, me.auth, fileId),
        "NOT_FOUND",
      );
    });
  },
  { createStorage: () => storage },
);

const createPendingFile = async (
  testApp: TestApp,
  auth: AuthHeaders,
  input: {
    kind: "WORKSPACE_LOGO" | "EVENT_IMAGE" | "USER_AVATAR" | "TEMPLATE_MEDIA";
    workspaceId?: string;
    eventId?: string;
  },
): Promise<string> => {
  const body = await postGraphQL<CreateUploadBody>({
    app: testApp.app,
    query: CREATE_FILE_UPLOAD,
    variables: {
      input: {
        ...input,
        name: "logo.png",
        contentType: "image/png",
        sizeBytes: pngBytes().byteLength,
      },
    },
    headers: auth,
  });
  expectNoGraphQLErrors(body);
  const fileId = body.data?.createFileUpload.file.id;
  if (!fileId) throw new Error("createFileUpload failed");
  return fileId;
};

const createUploadedFile = async (
  testApp: TestApp,
  auth: AuthHeaders,
  input: Parameters<typeof createPendingFile>[2],
): Promise<string> => {
  const body = await postGraphQL<CreateUploadBody>({
    app: testApp.app,
    query: CREATE_FILE_UPLOAD,
    variables: {
      input: {
        ...input,
        name: "logo.png",
        contentType: "image/png",
        sizeBytes: pngBytes().byteLength,
      },
    },
    headers: auth,
  });
  expectNoGraphQLErrors(body);
  const upload = body.data?.createFileUpload;
  if (!upload) throw new Error("createFileUpload failed");
  const row = await testApp.repos.files.findById(upload.file.id);
  if (!row) throw new Error("file row missing");
  storage.putObject({
    key: row.storageKey,
    body: pngBytes(),
    contentType: "image/png",
    metadata: Object.fromEntries(
      upload.headers
        .filter((header) => header.name.toLowerCase().startsWith("x-amz-meta-"))
        .map((header) => [
          header.name.toLowerCase().replace(/^x-amz-meta-/, ""),
          header.value,
        ]),
    ),
  });
  const completeBody = await postGraphQL({
    app: testApp.app,
    query: COMPLETE_FILE_UPLOAD,
    variables: { fileId: upload.file.id },
    headers: auth,
  });
  expectNoGraphQLErrors(completeBody);
  return upload.file.id;
};

const createEvent = async (
  testApp: TestApp,
  auth: AuthHeaders,
  workspaceId: string,
): Promise<string> => {
  const event = await createGraphQLEvent(testApp.app, auth, {
    workspaceId,
    name: "Launch",
  });
  return event.id;
};

const setLogo = (
  testApp: TestApp,
  auth: AuthHeaders,
  workspaceId: string,
  fileId: string | null,
) =>
  postGraphQL({
    app: testApp.app,
    query: SET_WORKSPACE_LOGO,
    variables: { workspaceId, fileId },
    headers: auth,
  });

const setEventImage = (
  testApp: TestApp,
  auth: AuthHeaders,
  eventId: string,
  fileId: string | null,
) =>
  postGraphQL({
    app: testApp.app,
    query: SET_EVENT_IMAGE,
    variables: { eventId, fileId },
    headers: auth,
  });

const deleteFile = (testApp: TestApp, auth: AuthHeaders, fileId: string) =>
  postGraphQL<{ deleteFile: { id: string; deletedAt: string | null } }>({
    app: testApp.app,
    query: DELETE_FILE,
    variables: { fileId },
    headers: auth,
  });

const deactivateWorkspace = (
  testApp: TestApp,
  auth: AuthHeaders,
  workspaceId: string,
) =>
  postGraphQL({
    app: testApp.app,
    query: DEACTIVATE_WORKSPACE,
    variables: { workspaceId },
    headers: auth,
  });
