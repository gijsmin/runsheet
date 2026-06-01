import { describe, expect, it } from "vitest";
import {
  decodeInvoiceCursor,
  decodeInvoiceNodeId,
  encodeInvoiceCursor,
  encodeInvoiceNodeId,
} from "./invoice-cursor";

describe("billing invoice cursors", () => {
  it("round-trips Stripe invoice ids through opaque cursors", () => {
    const cursor = encodeInvoiceCursor("in_test_123");

    expect(cursor).not.toContain("in_test_123");
    expect(decodeInvoiceCursor(cursor)).toEqual({
      stripeInvoiceId: "in_test_123",
    });
  });

  it("round-trips Stripe invoice ids through opaque node ids", () => {
    const id = encodeInvoiceNodeId("in_test_456");

    expect(id).not.toContain("in_test_456");
    expect(decodeInvoiceNodeId(id)).toEqual({
      stripeInvoiceId: "in_test_456",
    });
  });

  it("rejects malformed or wrong-kind cursor payloads", () => {
    expect(decodeInvoiceCursor("not-base64")).toBeNull();
    expect(
      decodeInvoiceCursor(Buffer.from("not json").toString("base64url")),
    ).toBeNull();
    expect(
      decodeInvoiceCursor(
        Buffer.from(JSON.stringify({ kind: "other", i: "in_1" })).toString(
          "base64url",
        ),
      ),
    ).toBeNull();
  });
});
