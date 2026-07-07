import { activityLog, files } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import { createGraphQLEvent } from "@test/helpers/events";
import {
  type AuthHeaders,
  createGraphQLWorkspace,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import {
  createInMemoryStorageProvider,
  pdfBytes,
  pngBytes,
} from "@test/helpers/storage";
import { and, eq } from "drizzle-orm";
import { beforeEach, expect, it, vi } from "vitest";

const CREATE_FILE_UPLOAD = /* GraphQL */ `
  mutation CFU($input: CreateFileUploadInput!) {
    createFileUpload(input: $input) {
      file {
        id
        kind
        status
        name
        mimeType
        sizeBytes
        url
      }
      uploadUrl
      method
      headers { name value }
      expiresAt
    }
  }
`;

const COMPLETE_FILE_UPLOAD = /* GraphQL */ `
  mutation CFUComplete($fileId: ID!) {
    completeFileUpload(fileId: $fileId) {
      id
      kind
      status
      mimeType
      sizeBytes
      completedAt
    }
  }
`;

const DEACTIVATE_WORKSPACE = /* GraphQL */ `
  mutation DeactivateWorkspace($workspaceId: ID!) {
    deactivateWorkspace(workspaceId: $workspaceId) {
      workspace { id }
    }
  }
`;

const DELETE_EVENT = /* GraphQL */ `
  mutation DeleteEvent($eventId: ID!) {
    deleteEvent(eventId: $eventId) { id }
  }
`;

type UploadHeader = { name: string; value: string };
type CreateUploadBody = {
  createFileUpload: {
    file: {
      id: string;
      kind: string;
      status: string;
      name: string;
      mimeType: string | null;
      sizeBytes: number | null;
      url: string | null;
    };
    uploadUrl: string;
    method: string;
    headers: UploadHeader[];
    expiresAt: string;
  };
};

type CompleteUploadBody = {
  completeFileUpload: {
    id: string;
    status: string;
    mimeType: string | null;
    sizeBytes: number | null;
    completedAt: string | null;
  };
};

const storage = createInMemoryStorageProvider();

describeWithTestApp(
  "file upload flow",
  (getTestApp) => {
    let testApp: TestApp;

    beforeEach(async () => {
      testApp = getTestApp();
      storage.clear();
      await truncateAll(testApp.getDb());
      await seedSystemData(testApp.getDb());
    });

    it("creates a workspace logo upload and returns only browser-sendable headers", async () => {
      const me = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);

      const body = await createUpload(testApp, me.auth, {
        kind: "WORKSPACE_LOGO",
        workspaceId,
      });

      expectNoGraphQLErrors(body);
      const upload = body.data?.createFileUpload;
      expect(upload?.method).toBe("PUT");
      expect(upload?.file.status).toBe("PENDING");
      expect(upload?.file.name).toBe("logo.png");
      expect(upload?.file.url).toBeNull();
      expect(upload?.headers.some((h) => h.name === "Content-Length")).toBe(
        false,
      );
      expect(headerValue(upload?.headers ?? [], "Content-Type")).toBe(
        "image/png",
      );
      expect(headerValue(upload?.headers ?? [], "x-amz-meta-kind")).toBe(
        "workspace_logo",
      );

      const row = await testApp.repos.files.findById(upload?.file.id ?? "");
      // Flat, opaque key: `{fileId}.{ext}` — no workspace/event/user path.
      expect(row?.storageKey).toBe(`${row?.id}.png`);
    });

    it("completes a workspace logo upload and records safe activity", async () => {
      const me = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
      const createBody = await createUpload(testApp, me.auth, {
        kind: "WORKSPACE_LOGO",
        workspaceId,
      });
      expectNoGraphQLErrors(createBody);
      await putUploadedObject(testApp, createBody.data?.createFileUpload);

      const completeBody = await completeUpload(
        testApp,
        me.auth,
        createBody.data?.createFileUpload.file.id ?? "",
      );

      expectNoGraphQLErrors(completeBody);
      expect(completeBody.data?.completeFileUpload.status).toBe("UPLOADED");
      expect(completeBody.data?.completeFileUpload.mimeType).toBe("image/png");
      expect(completeBody.data?.completeFileUpload.completedAt).not.toBeNull();

      const activities = await testApp
        .getDb()
        .select()
        .from(activityLog)
        .where(
          and(
            eq(activityLog.workspaceId, workspaceId),
            eq(activityLog.type, "file.uploaded"),
          ),
        );
      expect(activities).toHaveLength(1);
      expect(activities[0]?.metadata).toMatchObject({
        file_id: createBody.data?.createFileUpload.file.id,
        kind: "workspace_logo",
        mime_type: "image/png",
        name: "logo.png",
      });
      expect(JSON.stringify(activities[0]?.metadata)).not.toContain("storage");
      expect(JSON.stringify(activities[0]?.metadata)).not.toContain(
        "uploadUrl",
      );
    });

    it("supports event-image and user-avatar upload scopes", async () => {
      const me = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
      const eventId = await createEvent(testApp, me.auth, workspaceId);

      const eventUpload = await createUpload(testApp, me.auth, {
        kind: "EVENT_IMAGE",
        eventId,
      });
      const avatarUpload = await createUpload(testApp, me.auth, {
        kind: "USER_AVATAR",
      });

      expectNoGraphQLErrors(eventUpload);
      expectNoGraphQLErrors(avatarUpload);
      await putUploadedObject(testApp, eventUpload.data?.createFileUpload);
      await putUploadedObject(testApp, avatarUpload.data?.createFileUpload);

      const eventComplete = await completeUpload(
        testApp,
        me.auth,
        eventUpload.data?.createFileUpload.file.id ?? "",
      );
      const avatarComplete = await completeUpload(
        testApp,
        me.auth,
        avatarUpload.data?.createFileUpload.file.id ?? "",
      );

      expectNoGraphQLErrors(eventComplete);
      expectNoGraphQLErrors(avatarComplete);

      const rows = await testApp
        .getDb()
        .select()
        .from(activityLog)
        .where(eq(activityLog.type, "file.uploaded"));
      expect(rows).toHaveLength(1);
      expect(rows[0]?.eventId).toBe(eventId);
    });

    it("rejects event-image upload creation for deleted events", async () => {
      const me = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
      const eventId = await createEvent(testApp, me.auth, workspaceId);

      await postGraphQL({
        app: testApp.app,
        query: DELETE_EVENT,
        variables: { eventId },
        headers: me.auth,
      });

      const body = await createUpload(testApp, me.auth, {
        kind: "EVENT_IMAGE",
        eventId,
      });

      expectGraphQLErrorCode(body, "NOT_FOUND");
    });

    it("rejects unauthorized workspace-logo upload attempts", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const stranger = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);

      const body = await createUpload(testApp, stranger.auth, {
        kind: "WORKSPACE_LOGO",
        workspaceId,
      });

      // A non-member must not learn the workspace exists -> NOT_FOUND (anti-enumeration).
      expectGraphQLErrorCode(body, "NOT_FOUND");
    });

    it("rejects invalid upload input before signing", async () => {
      const me = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);

      const body = await postGraphQL({
        app: testApp.app,
        query: CREATE_FILE_UPLOAD,
        variables: {
          input: {
            kind: "WORKSPACE_LOGO",
            workspaceId,
            name: "logo.gif",
            contentType: "image/gif",
            sizeBytes: 12,
          },
        },
        headers: me.auth,
      });

      expectGraphQLErrorCode(body, "INVALID_INPUT");
    });

    it("supports PDF uploads for template media", async () => {
      const me = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
      const eventId = await createEvent(testApp, me.auth, workspaceId);

      const createBody = await createUpload(testApp, me.auth, {
        kind: "TEMPLATE_MEDIA",
        eventId,
        name: "Travel & site map.pdf",
        contentType: "application/pdf",
        body: pdfBytes(),
      });
      expectNoGraphQLErrors(createBody);
      expect(createBody.data?.createFileUpload.file.kind).toBe(
        "TEMPLATE_MEDIA",
      );
      expect(
        headerValue(
          createBody.data?.createFileUpload.headers ?? [],
          "Content-Type",
        ),
      ).toBe("application/pdf");

      await putUploadedObject(testApp, createBody.data?.createFileUpload, {
        body: pdfBytes(),
      });
      const completeBody = await completeUpload(
        testApp,
        me.auth,
        createBody.data?.createFileUpload.file.id ?? "",
      );

      expectNoGraphQLErrors(completeBody);
      expect(completeBody.data?.completeFileUpload.status).toBe("UPLOADED");
      expect(completeBody.data?.completeFileUpload.mimeType).toBe(
        "application/pdf",
      );
      expect(completeBody.data?.completeFileUpload.sizeBytes).toBe(
        pdfBytes().byteLength,
      );
      const row = await testApp.repos.files.findById(
        createBody.data?.createFileUpload.file.id ?? "",
      );
      expect(row?.storageKey).toBe(`${row?.id}.pdf`);
    });

    it("rejects non-template PDF upload creation", async () => {
      const me = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
      const eventId = await createEvent(testApp, me.auth, workspaceId);

      const body = await createUpload(testApp, me.auth, {
        kind: "EVENT_IMAGE",
        eventId,
        name: "Travel & site map.pdf",
        contentType: "application/pdf",
        body: pdfBytes(),
      });

      expectGraphQLErrorCode(body, "INVALID_INPUT");
    });

    it("marks the pending row failed when presign URL creation fails", async () => {
      const me = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
      vi.spyOn(storage, "createPresignedPutUrl").mockRejectedValueOnce(
        new Error("signing failed"),
      );

      const body = await createUpload(testApp, me.auth, {
        kind: "WORKSPACE_LOGO",
        workspaceId,
      });

      expectGraphQLErrorCode(body, "INTERNAL_SERVER_ERROR");
      const rows = await testApp
        .getDb()
        .select()
        .from(files)
        .where(eq(files.workspaceId, workspaceId));
      expect(rows).toHaveLength(1);
      expect(rows[0]?.status).toBe("failed");
    });

    it("marks a pending upload failed when the object is missing", async () => {
      const me = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
      const createBody = await createUpload(testApp, me.auth, {
        kind: "WORKSPACE_LOGO",
        workspaceId,
      });

      const completeBody = await completeUpload(
        testApp,
        me.auth,
        createBody.data?.createFileUpload.file.id ?? "",
      );

      expectGraphQLErrorCode(completeBody, "FILE_UPLOAD_FAILED");
      await expectFileStatus(
        testApp,
        createBody.data?.createFileUpload.file.id ?? "",
        "failed",
      );
    });

    it("marks failed uploads for size, metadata, MIME, and expiry mismatches", async () => {
      const me = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);

      await expectValidationFailure(testApp, me.auth, workspaceId, {
        body: Buffer.concat([pngBytes(), Buffer.from("extra")]),
      });
      await expectValidationFailure(testApp, me.auth, workspaceId, {
        metadata: { kind: "user_avatar" },
      });
      await expectValidationFailure(testApp, me.auth, workspaceId, {
        body: Buffer.from("not an image"),
      });

      const expired = await createUpload(testApp, me.auth, {
        kind: "WORKSPACE_LOGO",
        workspaceId,
      });
      const expiredFileId = expired.data?.createFileUpload.file.id ?? "";
      await testApp
        .getDb()
        .update(files)
        .set({ uploadExpiresAt: new Date(Date.now() - 1_000) })
        .where(eq(files.id, expiredFileId));

      const expiredComplete = await completeUpload(
        testApp,
        me.auth,
        expiredFileId,
      );
      expectGraphQLErrorCode(expiredComplete, "FILE_UPLOAD_EXPIRED");
      await expectFileStatus(testApp, expiredFileId, "failed");
    });

    it("allows only the uploader to complete and keeps completion idempotent", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const other = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
      const createBody = await createUpload(testApp, owner.auth, {
        kind: "WORKSPACE_LOGO",
        workspaceId,
      });
      await putUploadedObject(testApp, createBody.data?.createFileUpload);
      const fileId = createBody.data?.createFileUpload.file.id ?? "";

      const otherComplete = await completeUpload(testApp, other.auth, fileId);
      expectGraphQLErrorCode(otherComplete, "FORBIDDEN");

      const first = await completeUpload(testApp, owner.auth, fileId);
      const second = await completeUpload(testApp, owner.auth, fileId);

      expectNoGraphQLErrors(first);
      expectNoGraphQLErrors(second);
      const activities = await testApp
        .getDb()
        .select()
        .from(activityLog)
        .where(eq(activityLog.type, "file.uploaded"));
      expect(activities).toHaveLength(1);
    });

    it("rejects completing workspace-owned uploads after workspace deactivation", async () => {
      const me = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
      const createBody = await createUpload(testApp, me.auth, {
        kind: "WORKSPACE_LOGO",
        workspaceId,
      });
      expectNoGraphQLErrors(createBody);
      await putUploadedObject(testApp, createBody.data?.createFileUpload);

      expectNoGraphQLErrors(
        await deactivateWorkspace(testApp, me.auth, workspaceId),
      );

      const completeBody = await completeUpload(
        testApp,
        me.auth,
        createBody.data?.createFileUpload.file.id ?? "",
      );

      expectGraphQLErrorCode(completeBody, "NOT_FOUND");
      await expectFileStatus(
        testApp,
        createBody.data?.createFileUpload.file.id ?? "",
        "pending",
      );
    });
  },
  { createStorage: () => storage },
);

const createUpload = (
  testApp: TestApp,
  auth: AuthHeaders,
  input: {
    kind: "WORKSPACE_LOGO" | "EVENT_IMAGE" | "USER_AVATAR" | "TEMPLATE_MEDIA";
    workspaceId?: string;
    eventId?: string;
    name?: string;
    contentType?: string;
    body?: Buffer;
  },
) => {
  const { body, name, contentType, ...scope } = input;
  return postGraphQL<CreateUploadBody>({
    app: testApp.app,
    query: CREATE_FILE_UPLOAD,
    variables: {
      input: {
        ...scope,
        name: name ?? "uploads/nested/logo.png",
        contentType: contentType ?? "image/png",
        sizeBytes: (body ?? pngBytes()).byteLength,
      },
    },
    headers: auth,
  });
};

const completeUpload = (testApp: TestApp, auth: AuthHeaders, fileId: string) =>
  postGraphQL<CompleteUploadBody>({
    app: testApp.app,
    query: COMPLETE_FILE_UPLOAD,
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

const putUploadedObject = async (
  testApp: TestApp,
  upload: CreateUploadBody["createFileUpload"] | undefined,
  overrides: {
    body?: Buffer;
    metadata?: Record<string, string>;
  } = {},
): Promise<void> => {
  if (!upload) throw new Error("upload payload missing");
  const row = await testApp.repos.files.findById(upload.file.id);
  if (!row) throw new Error("file row missing");
  storage.putObject({
    key: row.storageKey,
    body: overrides.body ?? pngBytes(),
    contentType: headerValue(upload.headers, "Content-Type") ?? "image/png",
    metadata: {
      ...metadataFromHeaders(upload.headers),
      ...(overrides.metadata ?? {}),
    },
  });
};

const metadataFromHeaders = (headers: UploadHeader[]): Record<string, string> =>
  Object.fromEntries(
    headers
      .filter((header) => header.name.toLowerCase().startsWith("x-amz-meta-"))
      .map((header) => [
        header.name.toLowerCase().replace(/^x-amz-meta-/, ""),
        header.value,
      ]),
  );

const headerValue = (
  headers: UploadHeader[],
  name: string,
): string | undefined =>
  headers.find((header) => header.name.toLowerCase() === name.toLowerCase())
    ?.value;

const expectFileStatus = async (
  testApp: TestApp,
  fileId: string,
  status: "pending" | "uploaded" | "failed",
): Promise<void> => {
  const row = await testApp.repos.files.findById(fileId);
  expect(row?.status).toBe(status);
};

const expectValidationFailure = async (
  testApp: TestApp,
  auth: AuthHeaders,
  workspaceId: string,
  overrides: {
    body?: Buffer;
    metadata?: Record<string, string>;
  },
): Promise<void> => {
  const createBody = await createUpload(testApp, auth, {
    kind: "WORKSPACE_LOGO",
    workspaceId,
  });
  expectNoGraphQLErrors(createBody);
  await putUploadedObject(
    testApp,
    createBody.data?.createFileUpload,
    overrides,
  );
  const fileId = createBody.data?.createFileUpload.file.id ?? "";
  const completeBody = await completeUpload(testApp, auth, fileId);
  expectGraphQLErrorCode(completeBody, "FILE_UPLOAD_FAILED");
  await expectFileStatus(testApp, fileId, "failed");
};
