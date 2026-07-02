import { describe, expect, it } from "vitest";
import { createUnsubscribeToken, verifyUnsubscribeToken } from "./token";

const secret = "test-unsubscribe-secret-32";

describe("unsubscribe token", () => {
  it("round-trips the signed payload", () => {
    const payload = {
      v: 1 as const,
      uid: "user-1",
      type: "system.workspace_deactivated",
    };

    const token = createUnsubscribeToken(payload, secret);

    expect(verifyUnsubscribeToken(token, secret)).toEqual(payload);
  });

  it("signs the exact payload part instead of a reserialized payload", () => {
    const token = createUnsubscribeToken(
      { v: 1, uid: "user-1", type: "system.workspace_deactivated" },
      secret,
    );
    const [, signaturePart] = token.split(".");
    const reorderedPayloadPart = Buffer.from(
      JSON.stringify({
        type: "system.workspace_deactivated",
        uid: "user-1",
        v: 1,
      }),
    ).toString("base64url");

    expect(
      verifyUnsubscribeToken(
        `${reorderedPayloadPart}.${signaturePart}`,
        secret,
      ),
    ).toBeNull();
  });

  it("rejects malformed tokens generically", () => {
    expect(verifyUnsubscribeToken("", secret)).toBeNull();
    expect(verifyUnsubscribeToken("not.a.valid.token", secret)).toBeNull();
    expect(verifyUnsubscribeToken("abc.def", secret)).toBeNull();
  });

  it("rejects correctly signed payloads with invalid shape", () => {
    const token = createUnsubscribeToken(
      { v: 1, uid: "user-1", type: "system.workspace_deactivated" },
      secret,
    );
    const [, signaturePart] = token.split(".");
    const invalidPayloadPart = Buffer.from(
      JSON.stringify({ v: 1, uid: "", type: "system.workspace_deactivated" }),
    ).toString("base64url");

    expect(
      verifyUnsubscribeToken(`${invalidPayloadPart}.${signaturePart}`, secret),
    ).toBeNull();
  });
});
