export type NumericCursorPayload<TField extends string> = {
  f: TField;
  v: number;
  i: string;
};

/** Encodes a small numeric keyset cursor as an opaque URL-safe string. */
export const encodeNumericCursor = <TField extends string>(
  payload: NumericCursorPayload<TField>,
): string => Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");

/**
 * Decodes and validates a numeric keyset cursor for the expected sort field.
 * @param cursor Opaque cursor produced by `encodeNumericCursor`.
 * @param allowedFields Sort fields accepted by the caller.
 * @param expectedField Sort field for the current query.
 */
export const decodeNumericCursor = <TField extends string>(
  cursor: string,
  allowedFields: readonly TField[],
  expectedField: TField,
): NumericCursorPayload<TField> | null => {
  try {
    const json = Buffer.from(cursor, "base64url").toString("utf8");
    const parsed = JSON.parse(json) as Partial<NumericCursorPayload<TField>>;
    if (
      typeof parsed.i !== "string" ||
      typeof parsed.v !== "number" ||
      !Number.isFinite(parsed.v) ||
      typeof parsed.f !== "string" ||
      !allowedFields.includes(parsed.f as TField)
    ) {
      return null;
    }
    if (parsed.f !== expectedField) return null;
    return { f: parsed.f, v: parsed.v, i: parsed.i };
  } catch {
    return null;
  }
};
