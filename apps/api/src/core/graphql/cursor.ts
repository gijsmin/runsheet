export type NumericCursorPayload<TField extends string> = {
  f: TField;
  v: number;
  i: string;
};

/** Encodes a small numeric keyset cursor as an opaque URL-safe string. */
export const encodeNumericCursor = <TField extends string>(
  payload: NumericCursorPayload<TField>,
): string => Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");

/** Decodes and validates a numeric keyset cursor for the expected sort field. */
export const decodeNumericCursor = <TField extends string>(
  cursor: string,
  allowedFields: readonly TField[],
  expectedField: TField,
): NumericCursorPayload<TField> | null => {
  try {
    const json = Buffer.from(cursor, "base64url").toString("utf8");
    const parsed: unknown = JSON.parse(json);
    if (
      !isRecord(parsed) ||
      typeof parsed.i !== "string" ||
      typeof parsed.v !== "number" ||
      !Number.isFinite(parsed.v) ||
      !isAllowedField(parsed.f, allowedFields)
    ) {
      return null;
    }
    if (parsed.f !== expectedField) return null;
    return { f: parsed.f, v: parsed.v, i: parsed.i };
  } catch {
    return null;
  }
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isAllowedField = <TField extends string>(
  value: unknown,
  allowedFields: readonly TField[],
): value is TField =>
  typeof value === "string" &&
  allowedFields.includes(value as TField);
