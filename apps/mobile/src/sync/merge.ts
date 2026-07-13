import type { SyncAttendeeNode } from "@/features/attendees/attendee.types";
import type { AttendeeUpdatePayload, BaselineSnapshot } from "./outbox-types";

/** Comparable projection of the fields an update can touch. */
type ComparableFields = {
  name?: string;
  email?: string | null;
  guestlistId?: string;
  eventDateIds?: readonly string[];
  customFieldValues?: readonly { customFieldId: string; value: unknown }[];
};

const FIELD_KEYS = ["name", "email", "guestlistId", "eventDateIds"] as const;
type FieldKey = (typeof FIELD_KEYS)[number];

const nodeFields = (node: SyncAttendeeNode): Required<ComparableFields> => ({
  name: node.name,
  email: node.email,
  guestlistId: node.guestlist.id,
  eventDateIds: node.eventDates.map((date) => date.id),
  customFieldValues: node.customFieldValues.map((value) => ({
    customFieldId: value.customField.id,
    value: value.value,
  })),
});

/** Order-insensitive, JSON-normalized equality per field kind. */
const fieldEquals = (key: FieldKey, a: unknown, b: unknown): boolean => {
  if (key === "eventDateIds") {
    const left = [...((a as readonly string[] | undefined) ?? [])].sort();
    const right = [...((b as readonly string[] | undefined) ?? [])].sort();
    return JSON.stringify(left) === JSON.stringify(right);
  }
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
};

export type DirtyMergePlan =
  | {
      action: "rebase";
      /** Server moved without touching local edits: adopt its version so the
       * queued update's expectedVersion stays honest, and take server values
       * for untouched fields. */
      newBaseVersion: number;
      serverFields: ComparableFields;
    }
  | {
      action: "conflict";
      conflictFields: readonly string[];
      serverFields: ComparableFields;
      serverSnapshot: ComparableFields;
      localSnapshot: ComparableFields;
    }
  | { action: "none" };

/**
 * Merge rule for a pulled node over a row with pending local edits, anchored
 * on the update's baseline (no reliable server versions per field exist):
 * - server(field) == baseline(field): server has not moved → keep local
 * - server(field) == local(field): both sides agree → keep local
 * - otherwise: same field changed on both sides → conflict, never silently
 *   overwritten
 * Untouched fields always follow the server. When nothing conflicts, the
 * baseline rebases onto the server's version (a concurrent check-in bumps
 * the version without touching fields — that must not fail the queued edit).
 */
export const planDirtyRowMerge = (args: {
  node: SyncAttendeeNode;
  baseline: BaselineSnapshot | null;
  localPatch: AttendeeUpdatePayload;
  localRow: ComparableFields;
}): DirtyMergePlan => {
  const server = nodeFields(args.node);

  // No baseline (e.g. only check-in ops pending): nothing to compare — the
  // row keeps local values; server metadata still lands via the caller.
  if (!args.baseline) {
    return {
      action: "rebase",
      newBaseVersion: args.node.version,
      serverFields: server,
    };
  }

  const conflictFields: string[] = [];
  const scalarConflictFields: FieldKey[] = [];
  for (const key of FIELD_KEYS) {
    if (!(key in args.baseline.fields)) continue; // untouched → server wins
    const baselineValue = args.baseline.fields[key];
    const serverValue = server[key];
    const localValue = args.localPatch[key] ?? args.localRow[key];
    if (fieldEquals(key, serverValue, baselineValue)) continue;
    if (fieldEquals(key, serverValue, localValue)) continue;
    conflictFields.push(key);
    scalarConflictFields.push(key);
  }

  const baselineCustomValues = new Map(
    (args.baseline.fields.customFieldValues ?? []).map((entry) => [
      entry.customFieldId,
      entry.value,
    ]),
  );
  const serverCustomValues = new Map(
    server.customFieldValues.map((entry) => [entry.customFieldId, entry.value]),
  );
  const customServerSnapshot: Array<{
    customFieldId: string;
    value: unknown;
  }> = [];
  const customLocalSnapshot: Array<{
    customFieldId: string;
    value: unknown;
  }> = [];
  for (const local of args.localPatch.customFieldValues ?? []) {
    const baselineValue = baselineCustomValues.get(local.customFieldId) ?? null;
    const serverValue = serverCustomValues.get(local.customFieldId) ?? null;
    if (fieldEquals("name", serverValue, baselineValue)) continue;
    if (fieldEquals("name", serverValue, local.value)) continue;
    conflictFields.push(`customFieldValues:${local.customFieldId}`);
    customServerSnapshot.push({
      customFieldId: local.customFieldId,
      value: serverValue,
    });
    customLocalSnapshot.push(local);
  }

  if (conflictFields.length > 0) {
    const localSnapshot: ComparableFields = {};
    for (const key of scalarConflictFields) {
      (localSnapshot as Record<string, unknown>)[key] =
        args.localPatch[key] ?? args.localRow[key];
    }
    const serverSnapshot: ComparableFields = {};
    for (const key of scalarConflictFields) {
      (serverSnapshot as Record<string, unknown>)[key] = server[key];
    }
    if (customServerSnapshot.length > 0) {
      serverSnapshot.customFieldValues = customServerSnapshot;
      localSnapshot.customFieldValues = customLocalSnapshot;
    }
    return {
      action: "conflict",
      conflictFields,
      serverFields: server,
      serverSnapshot,
      localSnapshot,
    };
  }

  return {
    action: "rebase",
    newBaseVersion: args.node.version,
    serverFields: server,
  };
};

export type { ComparableFields };
