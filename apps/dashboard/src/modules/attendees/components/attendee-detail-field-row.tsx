import { useTranslation } from "@runsheet/i18n";
import { CheckboxFieldRow } from "@/modules/attendees/components/attendee-detail-field-row/checkbox-field-row";
import {
  fieldPlaceholder,
  selectValidator,
} from "@/modules/attendees/components/attendee-detail-field-row/helpers";
import { MultiSelectFieldRow } from "@/modules/attendees/components/attendee-detail-field-row/multi-select-field-row";
import {
  InlineEditableSelect,
  InlineEditableText,
} from "@/modules/attendees/components/inline-editable-field";
import {
  buildCustomFieldValueSet,
  customFieldInputString,
  customFieldInputType,
  customFieldValueEquals,
  isTextLikeField,
  validateCustomFieldValue,
} from "@/modules/attendees/lib/attendee-detail-fields";
import {
  type CustomFieldValueEntry,
  type FieldValue,
  parseFieldOptions,
} from "@/modules/attendees/lib/attendee-form-model";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

type AttendeeDetailFieldRowProps = {
  field: CustomFieldRecord;
  /** The stored value for this field (already coerced to the editor shape). */
  value: FieldValue;
  /** All active fields (needed to rebuild the full value-set on commit). */
  activeFields: readonly CustomFieldRecord[];
  /** Stored value for every active field id (to preserve siblings on commit). */
  storedById: ReadonlyMap<string, FieldValue>;
  readOnly: boolean;
  /** Persists the full value-set with this field changed. */
  commit: (entries: CustomFieldValueEntry[]) => Promise<unknown>;
};

/**
 * Renders one read-first custom-field row with the right inline editor for its
 * field type. Each commit rebuilds the active guestlist value set while
 * preserving sibling values.
 */
export const AttendeeDetailFieldRow = ({
  field,
  value,
  activeFields,
  storedById,
  readOnly,
  commit,
}: AttendeeDetailFieldRowProps) => {
  const t = useTranslation();
  const commitValue = (next: FieldValue) =>
    commit(buildCustomFieldValueSet(activeFields, storedById, field.id, next));
  const placeholder = fieldPlaceholder(t, field);

  if (isTextLikeField(field.type) || field.type === "LONG_TEXT") {
    return (
      <InlineEditableText<FieldValue>
        label={field.label}
        required={field.required}
        readOnly={readOnly}
        value={customFieldInputString(value) || null}
        storedValue={value}
        equals={customFieldValueEquals}
        type={customFieldInputType(field.type)}
        inputMode={field.type === "NUMBER" ? "decimal" : undefined}
        multiline={field.type === "LONG_TEXT"}
        placeholder={placeholder}
        validate={(draft) => validateCustomFieldValue(field, draft)}
        commit={(next) => commitValue(next)}
      />
    );
  }

  if (field.type === "SELECT") {
    const options = parseFieldOptions(field.options);
    return (
      <InlineEditableSelect
        label={field.label}
        required={field.required}
        readOnly={readOnly}
        value={typeof value === "string" ? value : null}
        options={options}
        placeholder={placeholder}
        clearLabel={t("attendees.fields.optional")}
        validate={(draft) => selectValidator(field, draft)}
        commit={(next) => commitValue(next)}
      />
    );
  }

  if (field.type === "CHECKBOX") {
    return (
      <CheckboxFieldRow
        field={field}
        checked={value === true}
        readOnly={readOnly}
        commit={(next) => commitValue(next)}
      />
    );
  }

  // MULTI_SELECT
  return (
    <MultiSelectFieldRow
      field={field}
      value={Array.isArray(value) ? value : []}
      readOnly={readOnly}
      commit={(next) => commitValue(next)}
    />
  );
};
