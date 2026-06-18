import { describe, expect, it } from "vitest";
import {
  decryptOutboxBody,
  encryptOutboxBody,
  isEncryptedOutboxBody,
} from "./body-encryption";

const KEY = Buffer.from("dev-only-insecure-outbox-key-32b").toString(
  "base64url",
);
const WRONG_KEY = Buffer.from("another-insecure-outbox-key-32by").toString(
  "base64url",
);

describe("outbox body encryption", () => {
  it("round-trips an encrypted body back to the original plaintext", () => {
    const plain =
      "<p>Reset link: https://app.example/reset?token=raw-secret</p>";
    const envelope = encryptOutboxBody(plain, KEY);

    expect(isEncryptedOutboxBody(envelope)).toBe(true);
    expect(envelope).not.toContain("raw-secret");
    expect(decryptOutboxBody(envelope, KEY)).toBe(plain);
  });

  it("round-trips an empty-string body", () => {
    const envelope = encryptOutboxBody("", KEY);

    expect(isEncryptedOutboxBody(envelope)).toBe(true);
    expect(decryptOutboxBody(envelope, KEY)).toBe("");
  });

  it("fails to decrypt with the wrong key (GCM auth-tag mismatch)", () => {
    const envelope = encryptOutboxBody("secret body", KEY);

    expect(() => decryptOutboxBody(envelope, WRONG_KEY)).toThrow();
  });

  it("fails to decrypt a tampered ciphertext", () => {
    const envelope = encryptOutboxBody("secret body", KEY);
    const parts = envelope.split(":");
    const tampered = [...parts.slice(0, 5), `${parts[5]}ff`].join(":");

    expect(() => decryptOutboxBody(tampered, KEY)).toThrow();
  });

  it("throws on a malformed envelope", () => {
    expect(() =>
      decryptOutboxBody("enc:v1:primary:not-enough-parts", KEY),
    ).toThrow(/Invalid encrypted outbox body envelope/);
  });

  it("returns a non-encrypted value unchanged", () => {
    expect(decryptOutboxBody("plain not-an-envelope", KEY)).toBe(
      "plain not-an-envelope",
    );
    expect(isEncryptedOutboxBody("plain not-an-envelope")).toBe(false);
  });

  it("uses a unique nonce per call so identical plaintext yields distinct ciphertext", () => {
    const plain = "same body";
    const a = encryptOutboxBody(plain, KEY);
    const b = encryptOutboxBody(plain, KEY);

    expect(a).not.toBe(b);
    expect(decryptOutboxBody(a, KEY)).toBe(plain);
    expect(decryptOutboxBody(b, KEY)).toBe(plain);
  });
});
