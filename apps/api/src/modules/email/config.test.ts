import { describe, expect, it } from "vitest";
import { parseEmailConfig } from "./config";

const HMAC_INTERNAL = "prod-internal-hmac-secret-32-chars-min";
const PROD_BASE = {
  MAIL_FROM_ADDRESS: "no-reply@example.invalid",
  MAIL_PUBLIC_API_ORIGIN: "https://api.example.invalid",
  HMAC_INTERNAL_SECRET: HMAC_INTERNAL,
  ENCRYPTION_SECRET: "ZGV2LW9ubHktaW5zZWN1cmUtb3V0Ym94LWtleS0zMmI",
} as NodeJS.ProcessEnv;

const TOKEN_SECRET = "prod-token-secret-at-least-32-chars-long";

describe("parseEmailConfig secrets", () => {
  it("uses tokenSecret for shared signing/hashing and its own internal bearer", () => {
    const cfg = parseEmailConfig(PROD_BASE, {
      isProduction: true,
      tokenSecret: TOKEN_SECRET,
    });
    expect(cfg.tokenSecret).toBe(TOKEN_SECRET);
    expect(cfg.internalHmacSecret).toBe(HMAC_INTERNAL);
  });

  it("requires HMAC_INTERNAL_SECRET in production", () => {
    const { HMAC_INTERNAL_SECRET: _omit, ...withoutBearer } = PROD_BASE;
    expect(() =>
      parseEmailConfig(withoutBearer as NodeJS.ProcessEnv, {
        isProduction: true,
        tokenSecret: TOKEN_SECRET,
      }),
    ).toThrow("HMAC_INTERNAL_SECRET");
  });
});
