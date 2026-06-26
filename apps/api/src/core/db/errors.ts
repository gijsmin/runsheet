import type { ErrorCode } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";

const POSTGRES_UNIQUE_VIOLATION = "23505";
const POSTGRES_FOREIGN_KEY_VIOLATION = "23503";
const POSTGRES_NOT_NULL_VIOLATION = "23502";
const POSTGRES_CHECK_VIOLATION = "23514";
const POSTGRES_SERIALIZATION_FAILURE = "40001";
const MAX_CAUSE_DEPTH = 8;

type PostgresError = {
  code: string;
  source: Record<string, unknown>;
};

type UniqueViolationMapping = {
  code: ErrorCode;
  message: string;
  path?: string[];
};

/** True for Postgres unique-violation errors (SQLSTATE 23505). */
export const isUniqueViolation = (err: unknown): boolean =>
  hasPostgresCode(err, POSTGRES_UNIQUE_VIOLATION);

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

/** True for Postgres foreign-key violation errors (SQLSTATE 23503). */
export const isForeignKeyViolation = (err: unknown): boolean =>
  hasPostgresCode(err, POSTGRES_FOREIGN_KEY_VIOLATION);

/** True for Postgres not-null violation errors (SQLSTATE 23502). */
export const isNotNullViolation = (err: unknown): boolean =>
  hasPostgresCode(err, POSTGRES_NOT_NULL_VIOLATION);

/** True for Postgres check-constraint violation errors (SQLSTATE 23514). */
export const isCheckViolation = (err: unknown): boolean =>
  hasPostgresCode(err, POSTGRES_CHECK_VIOLATION);

/** True for Postgres serialization failure errors (SQLSTATE 40001). */
export const isSerializationFailure = (err: unknown): boolean =>
  hasPostgresCode(err, POSTGRES_SERIALIZATION_FAILURE);

/** Maps supported Postgres errors to stable API errors, preserving the original cause. */
export const mapPostgresError = (err: unknown): ApiError | null => {
  const postgresError = findPostgresError(err);
  if (!postgresError) return null;

  const details = toPostgresDetails(postgresError);
  if (postgresError.code === POSTGRES_UNIQUE_VIOLATION) {
    return new ApiError("CONFLICT", "Database constraint conflict", {
      cause: err,
      details,
    });
  }
  if (postgresError.code === POSTGRES_FOREIGN_KEY_VIOLATION) {
    return new ApiError("INVALID_INPUT", "Invalid database reference", {
      cause: err,
      details,
    });
  }
  if (postgresError.code === POSTGRES_NOT_NULL_VIOLATION) {
    return new ApiError("INVALID_INPUT", "Missing required database value", {
      cause: err,
      details,
    });
  }
  if (postgresError.code === POSTGRES_CHECK_VIOLATION) {
    return new ApiError("INVALID_INPUT", "Invalid database value", {
      cause: err,
      details,
    });
  }
  if (postgresError.code === POSTGRES_SERIALIZATION_FAILURE) {
    return new ApiError("CONFLICT", "Transaction conflict", {
      cause: err,
      details,
    });
  }

  return null;
};

/** Maps a unique violation to a domain-specific API error, or falls back to the generic Postgres mapper. */
export const mapUniqueViolation = (
  err: unknown,
  mapping: UniqueViolationMapping,
): ApiError | null => {
  if (isUniqueViolation(err)) {
    return new ApiError(
      mapping.code,
      mapping.message,
      mapping.path === undefined
        ? { cause: err }
        : { cause: err, path: mapping.path },
    );
  }
  return mapPostgresError(err);
};

const hasPostgresCode = (err: unknown, code: string): boolean =>
  findPostgresError(err)?.code === code;

const findPostgresError = (err: unknown, depth = 0): PostgresError | null => {
  if (!isObject(err) || depth > MAX_CAUSE_DEPTH) return null;
  const code = getStringField(err, "code");
  if (
    code === POSTGRES_UNIQUE_VIOLATION ||
    code === POSTGRES_FOREIGN_KEY_VIOLATION ||
    code === POSTGRES_NOT_NULL_VIOLATION ||
    code === POSTGRES_CHECK_VIOLATION ||
    code === POSTGRES_SERIALIZATION_FAILURE
  ) {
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
