# 04. Dashboard settings form description/location

## Spec Section

[0025 §API or Handler Changes](../../specs/0025-event-settings-and-memberships.md),
§Validation Rules, §UI Notes.

## Objective

Wire `description` and `location` into the existing Settings → General form
plumbing, including default values, validation, autosave, server errors, and
reset behavior.

## Context

GraphQL documents already select/return the fields, but
`useEventSettingsForm` and autosave state only support `name`, `slug`, and
`timezone`.

## Dependencies

- Task 03.

## Files Likely Affected

- `apps/dashboard/src/modules/events/hooks/use-event-settings-form.ts`
- `apps/dashboard/src/modules/events/lib/event-settings-autosave.ts`
- `apps/dashboard/src/modules/events/api/use-update-event.ts`
- `apps/dashboard/src/graphql/queries/event-by-slug.ts`, only if repo inspection
  discovers drift; current code already selects `description` and `location`.
- `apps/dashboard/src/graphql/mutations/update-event.ts`, only if repo inspection
  discovers drift; current code already returns `description` and `location`.
- `apps/dashboard/src/modules/events/components/event-general-settings-page.tsx`
  temporarily, until Task 07 replaces composition.
- `packages/i18n/src/locales/en/events.ts`

## Concrete Implementation Steps

- Add `description` and `location` to `EventSettingsFormValues`.
- Extend the React Hook Form schema using `eventDescriptionSchema` and
  `eventLocationSchema`.
- Default `description` and `location` to `event.description ?? ""` and
  `event.location ?? ""`.
- Include fields in reset behavior when active event data changes.
- Add server-error mappings for `description` and `location`.
- Ensure `createSubmission` reads saved values correctly even though saved values
  are nullable and form values are strings.
- Confirm `useUpdateEvent` types accept the fields from generated GraphQL types.
- Do not edit GraphQL documents for description/location unless current generated
  types prove the documents have drifted.
- Add or update i18n keys for description/location labels, helpers, and errors.
- Run `pnpm codegen` immediately if any GraphQL document is changed.
- Do not add per-field spinners if Task 07 will replace them with a page-level
  save tag; preserve current behavior only as an interim step if needed.

## Acceptance Criteria

- Description and location fields can be edited, validated, submitted, cleared to
  `null`, and reset.
- Empty string and whitespace-only input clear the corresponding backend field.
- Invalid over-length input surfaces field-level validation and does not submit.
- Saving description/location does not refresh the event shell or navigate.
- Existing name, slug, and timezone behavior remains unchanged.

## Testing Requirements

- Covered by Task 03 helper tests for decision mapping.
- Typecheck must prove generated GraphQL input/result types include
  description/location.
- Backend clear-to-null persistence is covered by Task 02.
- Whitespace-only to `null` mapping is covered here and in Task 03; backend tests
  cover explicit `null` persistence.

## Risks / Edge Cases

- React Hook Form must remain in string land; do not store `null` as the field
  value in the form.
- Slug confirmation behavior must remain isolated to slug changes.

## Permission Keys Touched

- UI edit affordance uses `canEditEventSettings`:
  `event.settings.manage + event.update`.
- Backend authority follows approved Task 00/01 dual-key enforcement.

## Activity Log Entries

- Existing backend `event.updated` with field deltas.

## Handoff Notes

Task 07 will move these fields into `EventBasicsSection`; keep this hook generic
enough that the new component can consume it without another rewrite.
