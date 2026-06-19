import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
  type AuthHeaders,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { createInMemoryStorageProvider, pngBytes } from "@test/helpers/storage";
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

const SET_USER_AVATAR = /* GraphQL */ `
  mutation SetUserAvatar($fileId: ID) {
    setUserAvatar(fileId: $fileId) { id }
  }
`;

const DELETE_FILE = /* GraphQL */ `
  mutation DeleteFile($fileId: ID!) {
    deleteFile(fileId: $fileId) { id deletedAt }
  }
`;

type CreateUploadBody = {
  createFileUpload: {
    file: { id: string };
    headers: Array<{ name: string; value: string }>;
  };
};

describeWithTestApp(
  "setUserAvatar",
  (getTestApp) => {
    let testApp: TestApp;

    beforeEach(async () => {
      testApp = getTestApp();
      storage.clear();
      await truncateAll(testApp.getDb());
      await seedSystemData(testApp.getDb());
    });

    it("links an uploaded avatar file to the caller", async () => {
      const me = await registerGraphQLUser(testApp.app);
      const fileId = await createUploadedAvatar(testApp, me.auth);

      const body = await postGraphQL<{ setUserAvatar: { id: string } }>({
        app: testApp.app,
        query: SET_USER_AVATAR,
        variables: { fileId },
        headers: me.auth,
      });

      expectNoGraphQLErrors(body);
      const user = await testApp.repos.users.findById(me.id);
      expect(user?.avatarFileId).toBe(fileId);
    });

    it("replaces the current avatar and unlinks the previous file", async () => {
      const me = await registerGraphQLUser(testApp.app);
      const firstId = await createUploadedAvatar(testApp, me.auth);
      const secondId = await createUploadedAvatar(testApp, me.auth);

      await setAvatar(testApp, me.auth, firstId);
      await setAvatar(testApp, me.auth, secondId);

      const user = await testApp.repos.users.findById(me.id);
      expect(user?.avatarFileId).toBe(secondId);

      // The replaced file is no longer linked, so it can be deleted.
      const deleteFirst = await postGraphQL<{
        deleteFile: { deletedAt: string | null };
      }>({
        app: testApp.app,
        query: DELETE_FILE,
        variables: { fileId: firstId },
        headers: me.auth,
      });
      expectNoGraphQLErrors(deleteFirst);
      expect(deleteFirst.data?.deleteFile.deletedAt).not.toBeNull();
    });

    it("unlinks the avatar when fileId is null", async () => {
      const me = await registerGraphQLUser(testApp.app);
      const fileId = await createUploadedAvatar(testApp, me.auth);
      await setAvatar(testApp, me.auth, fileId);

      await setAvatar(testApp, me.auth, null);

      const user = await testApp.repos.users.findById(me.id);
      expect(user?.avatarFileId).toBeNull();

      const deleteBody = await postGraphQL({
        app: testApp.app,
        query: DELETE_FILE,
        variables: { fileId },
        headers: me.auth,
      });
      expectNoGraphQLErrors(deleteBody);
    });

    it("rejects linking another user's avatar file", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const other = await registerGraphQLUser(testApp.app);
      const fileId = await createUploadedAvatar(testApp, owner.auth);

      const body = await postGraphQL({
        app: testApp.app,
        query: SET_USER_AVATAR,
        variables: { fileId },
        headers: other.auth,
      });

      expectGraphQLErrorCode(body, "FORBIDDEN");
    });

    it("rejects a pending (not-yet-uploaded) avatar file", async () => {
      const me = await registerGraphQLUser(testApp.app);
      const fileId = await createPendingAvatar(testApp, me.auth);

      const body = await postGraphQL({
        app: testApp.app,
        query: SET_USER_AVATAR,
        variables: { fileId },
        headers: me.auth,
      });

      expectGraphQLErrorCode(body, "FILE_NOT_UPLOADED");
    });

    it("rejects an already-deleted avatar file", async () => {
      const me = await registerGraphQLUser(testApp.app);
      const fileId = await createUploadedAvatar(testApp, me.auth);
      const deleteBody = await postGraphQL({
        app: testApp.app,
        query: DELETE_FILE,
        variables: { fileId },
        headers: me.auth,
      });
      expectNoGraphQLErrors(deleteBody);

      const body = await postGraphQL({
        app: testApp.app,
        query: SET_USER_AVATAR,
        variables: { fileId },
        headers: me.auth,
      });

      expectGraphQLErrorCode(body, "FILE_ALREADY_DELETED");
    });
  },
  { createStorage: () => storage },
);

const setAvatar = async (
  testApp: TestApp,
  auth: AuthHeaders,
  fileId: string | null,
) => {
  const body = await postGraphQL({
    app: testApp.app,
    query: SET_USER_AVATAR,
    variables: { fileId },
    headers: auth,
  });
  expectNoGraphQLErrors(body);
  return body;
};

const createPendingAvatar = async (
  testApp: TestApp,
  auth: AuthHeaders,
): Promise<string> => {
  const body = await postGraphQL<CreateUploadBody>({
    app: testApp.app,
    query: CREATE_FILE_UPLOAD,
    variables: {
      input: {
        kind: "USER_AVATAR",
        name: "avatar.png",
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

const createUploadedAvatar = async (
  testApp: TestApp,
  auth: AuthHeaders,
): Promise<string> => {
  const body = await postGraphQL<CreateUploadBody>({
    app: testApp.app,
    query: CREATE_FILE_UPLOAD,
    variables: {
      input: {
        kind: "USER_AVATAR",
        name: "avatar.png",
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
