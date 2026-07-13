import type { ErrorCode } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";

const POSTGRES_UNIQUE_VIOLATION = "23505";
const MAX_CAUSE_DEPTH = 8;

/** Stable API error per supported Postgres SQLSTATE. */
const PG_ERROR_MAPPINGS: Record<string, { code: ErrorCode; message: string }> =
  {
    [POSTGRES_UNIQUE_VIOLATION]: {
      code: "CONFLICT",
      message: "Database constraint conflict",
    },
    // foreign-key violation
    "23503": { code: "INVALID_INPUT", message: "Invalid database reference" },
    // not-null violation
    "23502": {
      code: "INVALID_INPUT",
      message: "Missing required database value",
    },
    // check-constraint violation
    "23514": { code: "INVALID_INPUT", message: "Invalid database value" },
    // serialization failure
    "40001": { code: "CONFLICT", message: "Transaction conflict" },
  };

type PostgresError = {
  code: string;
  source: Record<string, unknown>;
};

type UniqueViolationMapping = {
  code: ErrorCode;
  message: string;
  path?: string[];
  details?: Record<string, unknown>;
  exposeDetails?: boolean;
};

/** True for Postgres unique-violation errors (SQLSTATE 23505). */
export const isUniqueViolation = (err: unknown): boolean =>
  findPostgresError(err)?.code === POSTGRES_UNIQUE_VIOLATION;

/**
 * The constraint name of a unique violation (23505), or null if `err` is not a
 * unique violation. Lets a caller retry only on a specific constraint (e.g. the
 * attendee access-key index) instead of any unique conflict in a transaction.
 */
export const uniqueViolationConstraint = (err: unknown): string | null => {
  const postgresError = findPostgresError(err);
  if (!postgresError || postgresError.code !== POSTGRES_UNIQUE_VIOLATION) {
    return null;
  }
  return (
    getStringField(postgresError.source, "constraint_name") ??
    getStringField(postgresError.source, "constraint") ??
    null
  );
};

/** Maps supported Postgres errors to stable API errors, preserving the original cause. */
export const mapPostgresError = (err: unknown): ApiError | null => {
  const postgresError = findPostgresError(err);
  if (!postgresError) return null;

  const mapping = PG_ERROR_MAPPINGS[postgresError.code];
  if (!mapping) return null;
  return new ApiError(mapping.code, mapping.message, {
    cause: err,
    details: toPostgresDetails(postgresError),
  });
};

/** Maps a unique violation to a domain-specific API error, or falls back to the generic Postgres mapper. */
export const mapUniqueViolation = (
  err: unknown,
  mapping: UniqueViolationMapping,
): ApiError | null => {
  if (isUniqueViolation(err)) {
    return new ApiError(mapping.code, mapping.message, {
      cause: err,
      ...(mapping.path === undefined ? {} : { path: mapping.path }),
      ...(mapping.details === undefined ? {} : { details: mapping.details }),
      ...(mapping.exposeDetails === undefined
        ? {}
        : { exposeDetails: mapping.exposeDetails }),
    });
  }
  return mapPostgresError(err);
};

const findPostgresError = (err: unknown, depth = 0): PostgresError | null => {
  if (!isObject(err) || depth > MAX_CAUSE_DEPTH) return null;
  const code = getStringField(err, "code");
  if (code !== undefined && code in PG_ERROR_MAPPINGS) {
    return { code, source: err };
  }

  return findPostgresError(err.cause, depth + 1);
};

const toPostgresDetails = (postgresError: PostgresError) => ({
  postgresCode: postgresError.code,
  ...optionalDetail("postgresDetail", postgresError.source, "detail"),
  ...optionalDetail(
    "constraint",
    postgresError.source,
    "constraint",
    "constraint_name",
  ),
  ...optionalDetail("table", postgresError.source, "table", "table_name"),
  ...optionalDetail("column", postgresError.source, "column", "column_name"),
  ...optionalDetail("schema", postgresError.source, "schema", "schema_name"),
});

const optionalDetail = (
  targetKey: string,
  source: Record<string, unknown>,
  ...sourceKeys: string[]
): Record<string, string> => {
  for (const sourceKey of sourceKeys) {
    const value = getStringField(source, sourceKey);
    if (value !== undefined) return { [targetKey]: value };
  }
  return {};
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const getStringField = (
  value: Record<string, unknown>,
  key: string,
): string | undefined => {
  const field = value[key];
  return typeof field === "string" ? field : undefined;
};
