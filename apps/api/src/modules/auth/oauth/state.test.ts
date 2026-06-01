import { describe, expect, it } from "vitest";
import {
  generateOAuthSecrets,
  hashOAuthNonce,
  hashOAuthState,
  timingSafeStringEqual,
} from "./state";

describe("OAuth state helpers", () => {
  it("generates independent state, nonce, and PKCE verifier values", () => {
    const first = generateOAuthSecrets();
    const second = generateOAuthSecrets();

    expect(first.state).not.toBe(second.state);
    expect(first.nonce).not.toBe(second.nonce);
    expect(first.pkceVerifier).not.toBe(second.pkceVerifier);
  });

  it("hashes state and nonce without echoing raw values", () => {
    expect(hashOAuthState("raw-state")).toMatch(/^[a-f0-9]{64}$/);
    expect(hashOAuthNonce("raw-nonce")).toMatch(/^[a-f0-9]{64}$/);
    expect(hashOAuthState("raw-state")).not.toBe("raw-state");
    expect(hashOAuthNonce("raw-nonce")).not.toBe("raw-nonce");
  });

  it("compares state strings timing-safely", () => {
    expect(timingSafeStringEqual("abc", "abc")).toBe(true);
    expect(timingSafeStringEqual("abc", "abd")).toBe(false);
    expect(timingSafeStringEqual("abc", "abcd")).toBe(false);
  });
});
