import type { StoredCustomField } from "../attendee.types";
import { customFieldOptions } from "./attendee-form-model";

export type CarryoverResult = {
  /** Values remapped onto the target guestlist's field ids. */
  carried: Record<string, unknown>;
  /** Labels of values that don't apply to the target guestlist. */
  dropped: string[];
};

const hasValue = (raw: unknown): boolean =>
  raw !== undefined &&
  raw !== null &&
  raw !== "" &&
  !(Array.isArray(raw) && raw.length === 0);

/**
 * Remaps custom-field values when the guestlist changes. A value carries over
 * only to a target field with the same stable `key` AND identical `type`, and
 * for option fields only when the value still exists in the target's options
 * (multi_select keeps the intersection). Everything else is reported in
 * `dropped` so the caller can confirm before clearing it — values are never
 * silently discarded, and never submitted against the wrong guestlist.
 */
export const diffGuestlistFieldCarryover = (
  fromFields: readonly StoredCustomField[],
  toFields: readonly StoredCustomField[],
  values: Readonly<Record<string, unknown>>,
): CarryoverResult => {
  const carried: Record<string, unknown> = {};
  const dropped: string[] = [];
  const targets = toFields.filter((field) => field.status === "ACTIVE");

  for (const from of fromFields) {
    if (from.status !== "ACTIVE") continue;
    const raw = values[from.id];
    if (!hasValue(raw)) continue;

    const target = targets.find(
      (field) =>
        field.key === from.key &&
        field.type.toLowerCase() === from.type.toLowerCase(),
    );
    if (!target) {
      dropped.push(from.label);
      continue;
    }

    const type = target.type.toLowerCase();
    if (type === "select") {
      const options = new Set(customFieldOptions(target).map((o) => o.value));
      if (typeof raw === "string" && options.has(raw)) carried[target.id] = raw;
      else dropped.push(from.label);
    } else if (type === "multi_select") {
      const options = new Set(customFieldOptions(target).map((o) => o.value));
      const kept = Array.isArray(raw)
        ? raw.filter((value) => typeof value === "string" && options.has(value))
        : [];
      if (kept.length > 0) carried[target.id] = kept;
      else dropped.push(from.label);
    } else {
      carried[target.id] = raw;
    }
  }

  return { carried, dropped };
};
