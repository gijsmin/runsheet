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

    expect(decodeInvoiceCursor(cursor)).toEqual({
      stripeInvoiceId: "in_test_123",
    });
  });

  it("round-trips Stripe invoice ids through opaque node ids", () => {
    const id = encodeInvoiceNodeId("in_test_456");

    expect(decodeInvoiceNodeId(id)).toEqual({
      stripeInvoiceId: "in_test_456",
    });
  });

  it("does not expose the raw Stripe id when base64url-decoded", () => {
    const cursor = encodeInvoiceCursor("in_test_secret_789");
    const nodeId = encodeInvoiceNodeId("in_test_secret_789");

    const cursorPlaintext = Buffer.from(cursor, "base64url").toString("utf8");
    const nodePlaintext = Buffer.from(nodeId, "base64url").toString("utf8");

    expect(cursorPlaintext).not.toContain("in_test_secret_789");
    expect(cursorPlaintext).not.toContain("in_test");
    expect(nodePlaintext).not.toContain("in_test_secret_789");
  });

  it("encodes deterministically so node ids stay stable across calls", () => {
    expect(encodeInvoiceNodeId("in_stable")).toBe(
      encodeInvoiceNodeId("in_stable"),
    );
    expect(encodeInvoiceCursor("in_stable")).toBe(
      encodeInvoiceCursor("in_stable"),
    );
  });

  it("fails safely on a tampered token", () => {
    const cursor = encodeInvoiceCursor("in_test_123");
    const raw = Buffer.from(cursor, "base64url");
    raw[raw.length - 1] = raw[raw.length - 1]! ^ 0xff;
    const tampered = raw.toString("base64url");

    expect(decodeInvoiceCursor(tampered)).toBeNull();
  });

  it("rejects a value encoded for a different kind", () => {
    const nodeId = encodeInvoiceNodeId("in_test_123");

    // A node id must not validate as a pagination cursor, and vice versa.
    expect(decodeInvoiceCursor(nodeId)).toBeNull();
    expect(decodeInvoiceNodeId(encodeInvoiceCursor("in_test_123"))).toBeNull();
  });

  it("rejects malformed values", () => {
    expect(decodeInvoiceCursor("not-base64-$$$")).toBeNull();
    expect(decodeInvoiceCursor("")).toBeNull();
    expect(
      decodeInvoiceCursor(Buffer.from("too-short").toString("base64url")),
    ).toBeNull();
  });
});
