import { useTranslation } from "@runsheet/i18n";
import { FieldControl } from "./attendee-field-editor/field-control";
import type { AttendeeFieldEditorProps } from "./attendee-field-editor/types";

/**
 * Shared custom-field value editor. Renders the 0026 field types
 * (text/long_text/email/phone/number/date/select/multi_select/checkbox) for the
 * attendee's current guestlist, driven by the pure `attendee-form-model`
 * reducer. Presentational + controlled, so the create form, the edit form, and
 * the Task 12 detail Overview tab all mount it without duplicating value logic
 * (spec 0029 §UI Notes; the QuickFields layout informs the per-field rows).
 */
export const AttendeeFieldEditor = ({
  fields,
  values,
  errors,
  disabled,
  dispatch,
}: AttendeeFieldEditorProps) => {
  const t = useTranslation();

  if (fields.length === 0) {
    return (
      <p className="text-text-3 text-xs">
        {t("attendees.fields.emptyCustomFields")}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {fields.map((field) => (
        <FieldControl
          key={field.id}
          field={field}
          value={values[field.id] ?? null}
          error={errors[field.id]}
          disabled={disabled}
          dispatch={dispatch}
        />
      ))}
    </div>
  );
};
