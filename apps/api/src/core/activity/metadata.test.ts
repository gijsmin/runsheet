import { describe, expect, it } from "vitest";
import { assertSafeActivityMetadata } from "@/core/activity/metadata";
import { ApiError } from "@/core/errors/api-error";

describe("assertSafeActivityMetadata", () => {
  describe("accepted shapes", () => {
    it.each([
      ["null", null],
      ["undefined", undefined],
      ["empty object", {}],
      ["string primitive", "scalar"],
      ["number primitive", 42],
      ["boolean primitive", true],
    ])("returns silently for %s", (_label, value) => {
      expect(() => assertSafeActivityMetadata(value)).not.toThrow();
    });

    it.each([
      [
        "role.created",
        {
          role_id: "r1",
          scope: "workspace",
          is_system: false,
          workspace_id: "w1",
          name: "Operator",
          initial_permission_count: 4,
        },
      ],
      [
        "workspace.updated field deltas",
        {
          name: { from: "Old", to: "New" },
        },
      ],
      [
        "role.permissions_changed",
        {
          added: ["event.view"],
          removed: [],
          final_count: 5,
        },
      ],
      [
        "workspace.member_invited",
        {
          invited_email: "person@example.com",
          role_id: "r1",
          expires_at: "2026-05-26T12:00:00.000Z",
        },
      ],
      [
        "item.updated",
        {
          name: { changed: true },
          description: { changed: true },
          category: { from: "access", to: "voucher" },
          applies_to_mode: {
            from: "not_date_specific",
            to: "specific_dates",
          },
          color: { from: null, to: "#FFAA00" },
          icon: { from: null, to: "ticket" },
          quantity_limit: { from: null, to: 250 },
          added: ["event-date-1"],
          removed: ["event-date-2"],
          guestlists: {
            added: ["guestlist-1"],
            removed: ["guestlist-2"],
          },
        },
      ],
      [
        "item.reordered",
        {
          ordered_ids: ["item-1", "item-2", "item-3"],
        },
      ],
      [
        "nested arrays of safe values",
        {
          items: [{ role_id: "r1" }, { role_id: "r2" }],
        },
      ],
    ])("accepts %s", (_label, value) => {
      expect(() => assertSafeActivityMetadata(value)).not.toThrow();
    });
  });

  describe("rejected sensitive keys", () => {
    it.each([
      "token",
      "tokenHash",
      "token_hash",
      "refreshToken",
      "passwordHash",
      "password",
      "secret",
      "clientSecret",
      "storage_key",
      "storageKey",
      "access_key",
      "accessKey",
      "key",
      "portal_url",
      "portalUrl",
      "portal_link",
      "portalLink",
      "rawUrl",
      "raw_url",
      "url",
      "fileUrl",
      "downloadUrl",
      "storageUrl",
      "inviteLink",
      "authorization",
      "cookie",
      "hash",
      "payment_method_id",
      "paymentIntentId",
      "charge_id",
      "receipt_url",
      "billing_details",
      "billingAddress",
      "fingerprint",
      "authorization_code",
      "network_transaction_id",
      "checks",
      "funding",
      "card",
      "card_id",
    ])("rejects top-level key %s", (key) => {
      expect(() => assertSafeActivityMetadata({ [key]: "value" })).toThrow(
        ApiError,
      );
    });

    it("rejects sensitive keys nested inside objects", () => {
      expect(() =>
        assertSafeActivityMetadata({ wrapper: { token: "x" } }),
      ).toThrow(ApiError);
    });

    it("rejects sensitive keys nested inside arrays", () => {
      expect(() =>
        assertSafeActivityMetadata({ list: [{ secret: "x" }] }),
      ).toThrow(ApiError);
    });

    it("uses INTERNAL_SERVER_ERROR with path + key in details (never the value)", () => {
      try {
        assertSafeActivityMetadata({ wrapper: { tokenHash: "leak-me" } });
        throw new Error("expected ApiError to be thrown");
      } catch (err) {
        expect(err).toBeInstanceOf(ApiError);
        const apiError = err as ApiError;
        expect(apiError.code).toBe("INTERNAL_SERVER_ERROR");
        expect(apiError.message).toBe("Unsafe activity metadata");
        expect(apiError.details).toEqual({
          path: "metadata.wrapper.tokenHash",
          key: "tokenHash",
        });
        expect(JSON.stringify(apiError.details)).not.toContain("leak-me");
      }
    });
  });

  describe("input safety", () => {
    it("does not mutate accepted input", () => {
      const input = {
        role_id: "r1",
        scope: "workspace",
        nested: { name: { from: "a", to: "b" } },
        list: [{ role_id: "r2" }],
      };
      const snapshot = JSON.parse(JSON.stringify(input));
      assertSafeActivityMetadata(input);
      expect(input).toEqual(snapshot);
    });
  });
});
