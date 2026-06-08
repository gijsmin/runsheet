import { describe, expect, it } from "vitest";
import { ApiError } from "../errors/api-error";
import {
  isCheckViolation,
  isForeignKeyViolation,
  isNotNullViolation,
  isSerializationFailure,
  isUniqueViolation,
  mapPostgresError,
  mapUniqueViolation,
} from "./errors";

describe("isUniqueViolation", () => {
  it("detects direct Postgres unique-violation errors", () => {
    expect(isUniqueViolation({ code: "23505" })).toBe(true);
  });

  it("detects Drizzle-wrapped Postgres unique-violation errors", () => {
    expect(
      isUniqueViolation({
        name: "DrizzleQueryError",
        cause: { code: "23505" },
      }),
    ).toBe(true);
  });
});

describe("Postgres SQLSTATE helpers", () => {
  it("detects supported constraint and transaction errors through wrappers", () => {
    expect(isForeignKeyViolation({ cause: { code: "23503" } })).toBe(true);
    expect(isNotNullViolation({ cause: { code: "23502" } })).toBe(true);
    expect(isCheckViolation({ cause: { code: "23514" } })).toBe(true);
    expect(isSerializationFailure({ cause: { code: "40001" } })).toBe(true);
  });
});

describe("mapPostgresError", () => {
  it("maps unique violations to CONFLICT while preserving cause and details", () => {
    const postgresError = {
      code: "23505",
      constraint_name: "users_email_unique",
      detail: "Key (email) already exists.",
      table_name: "users",
    };
    const wrappedError = {
      name: "DrizzleQueryError",
      cause: postgresError,
    };

    const mapped = mapPostgresError(wrappedError);

    expect(mapped).toBeInstanceOf(ApiError);
    expect(mapped).toMatchObject({
      code: "CONFLICT",
      message: "Database constraint conflict",
      cause: wrappedError,
      details: {
        postgresCode: "23505",
        postgresDetail: "Key (email) already exists.",
        constraint: "users_email_unique",
        table: "users",
      },
    });
  });

  it.each([
    ["23503", "INVALID_INPUT", "Invalid database reference"],
    ["23502", "INVALID_INPUT", "Missing required database value"],
    ["23514", "INVALID_INPUT", "Invalid database value"],
    ["40001", "CONFLICT", "Transaction conflict"],
  ] as const)("maps SQLSTATE %s to %s", (code, expectedCode, message) => {
    const mapped = mapPostgresError({
      code,
      column_name: "workspace_id",
      schema_name: "public",
    });

    expect(mapped).toMatchObject({
      code: expectedCode,
      message,
      details: {
        postgresCode: code,
        column: "workspace_id",
        schema: "public",
      },
    });
  });

  it("returns null for unknown errors and unsupported SQLSTATE values", () => {
    expect(mapPostgresError(new Error("boom"))).toBeNull();
    expect(mapPostgresError({ code: "22001" })).toBeNull();
  });
});

describe("mapUniqueViolation", () => {
  it("maps unique violations to a domain-specific ApiError", () => {
    const err = { code: "23505" };

    const mapped = mapUniqueViolation(err, {
      code: "SLUG_TAKEN",
      message: "Workspace slug is already in use",
      path: ["slug"],
    });

    expect(mapped).toBeInstanceOf(ApiError);
    expect(mapped).toMatchObject({
      code: "SLUG_TAKEN",
      message: "Workspace slug is already in use",
      cause: err,
      path: ["slug"],
    });
  });

  it("falls back to the generic Postgres mapper for other supported SQLSTATEs", () => {
    const mapped = mapUniqueViolation(
      { code: "23503", table_name: "workspace_members" },
      {
        code: "CONFLICT",
        message: "Workspace member already exists",
      },
    );

    expect(mapped).toMatchObject({
      code: "INVALID_INPUT",
      message: "Invalid database reference",
      details: {
        postgresCode: "23503",
        table: "workspace_members",
      },
    });
  });
});
