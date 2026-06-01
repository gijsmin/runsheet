import type { FieldNamesMarkedBoolean } from "react-hook-form";
import type { UpdateMeInput } from "@/modules/account/api/use-update-me";
import type { Viewer } from "@/modules/account/api/use-viewer";
import type { ProfileFormValues } from "@/modules/account/hooks/use-profile-form";

/** Trim and collapse empty/whitespace strings to `null`. */
export const normalizeNullableText = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
};

/**
 * Build the `updateMe` input from the dirty subset of profile fields.
 * Email is excluded — it flows through `requestEmailChange`.
 */
export const buildProfileUpdateInput = (
  values: ProfileFormValues,
  dirtyFields: Partial<FieldNamesMarkedBoolean<ProfileFormValues>>,
): UpdateMeInput => {
  const input: UpdateMeInput = {};
  if (dirtyFields.firstName === true) {
    input.firstName = normalizeNullableText(values.firstName);
  }
  if (dirtyFields.lastName === true) {
    input.lastName = normalizeNullableText(values.lastName);
  }
  if (dirtyFields.language === true) {
    input.language = values.language;
  }
  if (dirtyFields.timezone === true) {
    input.timezone = normalizeNullableText(values.timezone);
  }
  return input;
};

/**
 * RHF flags a field dirty on any keystroke. Use this trimmed/lowercased compare
 * to decide whether to actually fire `requestEmailChange` — whitespace- or
 * case-only edits are not a real change.
 */
export const isEmailDirty = (
  values: ProfileFormValues,
  viewer: Viewer,
): boolean =>
  values.email.trim().toLowerCase() !== viewer.email.trim().toLowerCase();
