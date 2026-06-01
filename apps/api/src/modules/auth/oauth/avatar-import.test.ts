import { lookup } from "node:dns/promises";
import type { FastifyBaseLogger } from "fastify";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AppContext } from "@/app/app-context";

vi.mock("node:dns/promises", () => ({
  lookup: vi.fn(),
}));

const OAUTH_TEST_TIMEOUT_MS = 20_000;

describe("importGoogleAvatarBestEffort", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it(
    "blocks IPv4-mapped private IPv6 targets before fetching",
    async () => {
      vi.mocked(lookup).mockResolvedValue([
        { address: "::ffff:127.0.0.1", family: 6 },
      ] as never);
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);
      const warn = vi.fn();

      const { importGoogleAvatarBestEffort } = await import("./avatar-import");

      await importGoogleAvatarBestEffort(makeAppContext(), {
        userId: "user_1",
        providerAccountId: "google-sub",
        pictureUrl: "https://lh3.googleusercontent.com/avatar",
        logger: { warn } as unknown as FastifyBaseLogger,
      });

      expect(fetchMock).not.toHaveBeenCalled();
      expect(warn).toHaveBeenCalledWith(
        expect.objectContaining({
          event: "auth.oauth_avatar_import_failed",
          reason_code: "private_address",
        }),
      );
    },
    OAUTH_TEST_TIMEOUT_MS,
  );

  it(
    "blocks non-Google avatar hosts before DNS lookup",
    async () => {
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);
      const warn = vi.fn();

      const { importGoogleAvatarBestEffort } = await import("./avatar-import");

      await importGoogleAvatarBestEffort(makeAppContext(), {
        userId: "user_1",
        providerAccountId: "google-sub",
        pictureUrl: "https://example.com/avatar.png",
        logger: { warn } as unknown as FastifyBaseLogger,
      });

      expect(lookup).not.toHaveBeenCalled();
      expect(fetchMock).not.toHaveBeenCalled();
      expect(warn).toHaveBeenCalledWith(
        expect.objectContaining({
          event: "auth.oauth_avatar_import_failed",
          reason_code: "non_google_avatar_host",
        }),
      );
    },
    OAUTH_TEST_TIMEOUT_MS,
  );

  it(
    "rejects redirects away from allowed Google avatar hosts",
    async () => {
      vi.mocked(lookup).mockResolvedValue([
        { address: "8.8.8.8", family: 4 },
      ] as never);
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(null, {
          status: 302,
          headers: { location: "https://example.com/avatar.png" },
        }),
      );
      vi.stubGlobal("fetch", fetchMock);
      const warn = vi.fn();

      const { importGoogleAvatarBestEffort } = await import("./avatar-import");

      await importGoogleAvatarBestEffort(makeAppContext(), {
        userId: "user_1",
        providerAccountId: "google-sub",
        pictureUrl: "https://lh3.googleusercontent.com/avatar",
        logger: { warn } as unknown as FastifyBaseLogger,
      });

      expect(fetchMock).toHaveBeenCalledOnce();
      expect(warn).toHaveBeenCalledWith(
        expect.objectContaining({
          event: "auth.oauth_avatar_import_failed",
          reason_code: "non_google_avatar_host",
        }),
      );
    },
    OAUTH_TEST_TIMEOUT_MS,
  );
});

const makeAppContext = (): AppContext =>
  ({
    repos: {
      users: {
        findById: vi.fn().mockResolvedValue({
          id: "user_1",
          avatarFileId: null,
        }),
      },
    },
    storage: {
      isConfigured: true,
      provider: "s3",
      bucket: "avatars",
      putObject: vi.fn(),
    },
    db: {
      transaction: vi.fn(),
    },
  }) as unknown as AppContext;
