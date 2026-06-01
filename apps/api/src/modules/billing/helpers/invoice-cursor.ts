type InvoiceCursorPayload = {
  k: "billing_invoice_cursor";
  i: string;
};

type InvoiceNodeIdPayload = {
  k: "billing_invoice";
  i: string;
};

export type DecodedInvoiceCursor = {
  stripeInvoiceId: string;
};

/** Encodes a Stripe invoice id as an opaque API pagination cursor. */
export const encodeInvoiceCursor = (stripeInvoiceId: string): string =>
  encodeInvoicePayload({ k: "billing_invoice_cursor", i: stripeInvoiceId });

/** Decodes an API invoice cursor, returning null for malformed payloads. */
export const decodeInvoiceCursor = (
  cursor: string,
): DecodedInvoiceCursor | null =>
  decodeInvoicePayload(cursor, "billing_invoice_cursor");

/** Encodes a Stripe invoice id as an opaque API node id. */
export const encodeInvoiceNodeId = (stripeInvoiceId: string): string =>
  encodeInvoicePayload({ k: "billing_invoice", i: stripeInvoiceId });

/** Decodes an API invoice node id, returning null for malformed payloads. */
export const decodeInvoiceNodeId = (id: string): DecodedInvoiceCursor | null =>
  decodeInvoicePayload(id, "billing_invoice");

const encodeInvoicePayload = (
  payload: InvoiceCursorPayload | InvoiceNodeIdPayload,
): string => Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");

const decodeInvoicePayload = (
  value: string,
  kind: InvoiceCursorPayload["k"] | InvoiceNodeIdPayload["k"],
): DecodedInvoiceCursor | null => {
  try {
    const parsed = JSON.parse(
      Buffer.from(value, "base64url").toString("utf8"),
    ) as Partial<InvoiceCursorPayload | InvoiceNodeIdPayload>;
    if (parsed.k !== kind || typeof parsed.i !== "string" || !parsed.i) {
      return null;
    }
    return { stripeInvoiceId: parsed.i };
  } catch {
    return null;
  }
};
