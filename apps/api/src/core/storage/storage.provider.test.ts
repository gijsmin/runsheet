import { describe, expect, it } from "vitest";
import { createStorageProvider } from "./storage.provider";
import type { StorageConfig } from "./storage.types";

const config = (overrides: Partial<StorageConfig>): StorageConfig => ({
  provider: "s3",
  region: "auto",
  bucket: "test-bucket",
  accessKeyId: "key",
  secretAccessKey: "secret",
  forcePathStyle: true,
  isConfigured: true,
  publicBaseUrl: null,
  ...overrides,
});

describe("getPublicUrl", () => {
  it("joins the public base url and the object key", () => {
    const storage = createStorageProvider(
      config({ publicBaseUrl: "https://files.runsheet.events" }),
    );
    expect(storage.getPublicUrl("abc123.png")).toBe(
      "https://files.runsheet.events/abc123.png",
    );
  });

  it("tolerates a trailing slash on the base url", () => {
    const storage = createStorageProvider(
      config({ publicBaseUrl: "https://files.runsheet.events/" }),
    );
    expect(storage.getPublicUrl("abc123.png")).toBe(
      "https://files.runsheet.events/abc123.png",
    );
  });

  it("appends the key raw (uuid + extension are url-safe, never encoded)", () => {
    const storage = createStorageProvider(
      config({ publicBaseUrl: "https://files.dev.runsheet.events" }),
    );
    expect(
      storage.getPublicUrl("7a6b5c4d-3e2f-4a1b-9c8d-7e6f5a4b3c2d.webp"),
    ).toBe(
      "https://files.dev.runsheet.events/7a6b5c4d-3e2f-4a1b-9c8d-7e6f5a4b3c2d.webp",
    );
  });

  it("returns null when no public base url is configured", () => {
    const storage = createStorageProvider(config({ publicBaseUrl: null }));
    expect(storage.getPublicUrl("abc123.png")).toBeNull();
  });

  it("returns null on the unconfigured (local/test) provider", () => {
    const storage = createStorageProvider(
      config({ isConfigured: false, publicBaseUrl: null }),
    );
    expect(storage.getPublicUrl("abc123.png")).toBeNull();
  });
});
