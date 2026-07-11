import { readFileSync } from "node:fs";
import path from "node:path";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import { sql } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

/**
 * Schema guarantees (spec 0029 §Non-Goals; spec 0037 §Data Model Changes):
 * - the `attendees` table carries the spec 0037 external-access columns
 *   (`access_key`, `accessed_at`, `access_count`) but NO order-linkage column and
 *   none of the dropped hash-model names; the access key is never exposed in the
 *   GraphQL SDL (it is a bearer secret stored directly);
 * - the `assigned_items` table carries the 0035 issuing columns but still no
 *   download / order columns (those belong to future Briefing / Orders specs);
 * - the GraphQL SDL exposes no briefing token/code output field, and the
 *   AssignedItem type carries no order-request surface (the request flow stays
 *   out of scope).
 */

const SCHEMA_DIR = path.resolve(__dirname, "../../../schema");
const readSchema = (file: string): string =>
  readFileSync(path.join(SCHEMA_DIR, file), "utf8");

describeWithTestApp("attendee schema (negative guarantees)", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  const columnsOf = async (table: string): Promise<Set<string>> => {
    // drizzle postgres-js `execute` returns the row list directly (see
    // events/connection.ts), so cast to the row shape rather than `{ rows }`.
    const rows = (await testApp.getDb().execute(sql`
      SELECT column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = ${table}
    `)) as unknown as Array<{ column_name: string }>;
    return new Set(rows.map((r) => r.column_name));
  };

  it("attendees table has the 0037 external-access columns but no order-linkage column", async () => {
    const columns = await columnsOf("attendees");
    expect(columns.has("display_number")).toBe(true); // sanity: table exists
    // Spec 0037 external-access columns are now present.
    for (const present of ["access_key", "accessed_at", "access_count"]) {
      expect(columns.has(present), present).toBe(true);
    }
    // The dropped hash-model names were never shipped; order linkage stays out of scope.
    for (const forbidden of [
      "briefing_token_hash",
      "briefing_last_opened_at",
      "briefing_open_count",
      "order_id",
    ]) {
      expect(columns.has(forbidden), forbidden).toBe(false);
    }
  });

  it("assigned_items table carries the 0035 issuing columns but no download/order columns", async () => {
    const columns = await columnsOf("assigned_items");
    expect(columns.has("status")).toBe(true); // sanity
    // Issuing columns are live as of 0035.
    for (const present of [
      "issued_at",
      "issued_by_actor_type",
      "issued_by_actor_id",
      "issue_source",
    ]) {
      expect(columns.has(present), present).toBe(true);
    }
    // Download (Briefing) and order (0032) linkage remain out of scope.
    for (const forbidden of ["download_file_id", "order_id"]) {
      expect(columns.has(forbidden), forbidden).toBe(false);
    }
  });

  it("the attendee SDL exposes a derived briefingUrl but no raw access key", () => {
    const sdl = readSchema("attendee.schema.graphql");
    expect(sdl).toMatch(/type Attendee /);
    expect(sdl).toContain("briefingUrl");
    // No briefing token / code / open-tracking / download-file output field. The
    // BRIEFING_PAGE_DOWNLOAD issue-source enum value (0035, forward-compat,
    // written by no path here) is the only permitted "briefing" mention.
    expect(sdl).not.toMatch(
      /briefingToken|briefingHash|briefingLastOpened|briefingOpenCount|briefingCode|downloadFile/i,
    );
    expect(sdl.toLowerCase()).not.toContain("token");
    // The external access key is a bearer secret: it is never exposed in the SDL
    // (no accessKey / access_key output field anywhere), per spec 0037.
    expect(sdl).not.toMatch(/access_?key/i);
    // deletedAt IS deliberately exposed (with version) as the soft-delete
    // tombstone for the mobile offline sync; order linkage stays out of scope.
    expect(sdl).toContain("deletedAt: DateTime");
    expect(sdl).toContain("version: Int!");
    expect(sdl.toLowerCase()).not.toContain("orderid");
  });

  it("the AssignedItem SDL type exposes 0035 issuing fields but no download/order-request fields", () => {
    const sdl = readSchema("attendee.schema.graphql");
    const assignedItemBlock =
      sdl.slice(sdl.indexOf("type AssignedItem")).split("}")[0] ?? "";
    expect(assignedItemBlock).toContain("status");
    // Issuing read fields are live as of 0035.
    expect(assignedItemBlock).toContain("issuedAt");
    expect(assignedItemBlock).toContain("issueSource");
    expect(assignedItemBlock).toContain("issuedBy");
    // Download (Briefing) and the order-request flow remain out of scope.
    for (const forbidden of ["download", "request"]) {
      expect(assignedItemBlock.toLowerCase(), forbidden).not.toContain(
        forbidden,
      );
    }
    // Approval-lifecycle + 0035 issuing/check-in mutations exist; the
    // order-request (`requestItem`) flow remains out of scope.
    expect(sdl).toMatch(
      /approveAssignedItems|declineAssignedItems|revokeAssignedItems|restoreAssignedItems/,
    );
    expect(sdl).toMatch(/issueAssignedItem/);
    expect(sdl).toMatch(/checkInAttendee/);
    expect(sdl).not.toMatch(/requestItem/);
  });

  it("CreateAttendeeInput / UpdateAttendeeInput accept no source/status/order fields", () => {
    const sdl = readSchema("attendee.schema.graphql");
    const inputBlock = (name: string) =>
      sdl.slice(sdl.indexOf(`input ${name}`)).split("}")[0] ?? "";
    for (const block of [
      inputBlock("CreateAttendeeInput"),
      inputBlock("UpdateAttendeeInput"),
    ]) {
      expect(block.toLowerCase()).not.toContain("source");
      expect(block.toLowerCase()).not.toContain("status");
      expect(block.toLowerCase()).not.toContain("displaynumber");
      expect(block.toLowerCase()).not.toContain("order");
    }
  });
});
