import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/app-error";
import { mapGoogleDisconnectError } from "./google-disconnect-error-map";

describe("mapGoogleDisconnectError", () => {
  it("maps disconnect protection codes", () => {
    expect(
      mapGoogleDisconnectError(
        new AppError({ code: "LAST_IDENTITY_PROTECTION", message: "" }),
      ),
    ).toBe("account.google.errors.lastIdentity");
    expect(
      mapGoogleDisconnectError(
        new AppError({ code: "LAST_OWNER_NO_PASSWORD", message: "" }),
      ),
    ).toBe("account.google.errors.lastOwnerNoPassword");
  });
});
