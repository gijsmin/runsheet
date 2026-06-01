import { useTranslation } from "@runsheet/i18n";
import { Checkbox } from "@runsheet/ui/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@runsheet/ui/components/ui/field";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import type { Dispatch } from "react";
import { useId } from "react";
import {
  type FieldValueAction,
  type FieldValueErrors,
  type FieldValueState,
  parseFieldOptions,
} from "@/modules/attendees/lib/attendee-form-model";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

type AttendeeFieldEditorProps = {
  /** ACTIVE custom fields of the attendee's current (or selected) guestlist. */
  fields: readonly CustomFieldRecord[];
  values: FieldValueState;
  errors: FieldValueErrors;
  disabled: boolean;
  dispatch: Dispatch<FieldValueAction>;
};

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

type FieldControlProps = {
  field: CustomFieldRecord;
  value: FieldValueState[string];
  error: string | undefined;
  disabled: boolean;
  dispatch: Dispatch<FieldValueAction>;
};

const FieldControl = ({
  field,
  value,
  error,
  disabled,
  dispatch,
}: FieldControlProps) => {
  const t = useTranslation();
  const controlId = useId();
  const invalid = error !== undefined;
  const setValue = (next: FieldValueState[string]) =>
    dispatch({ type: "set", customFieldId: field.id, value: next });

  const label = (
    <FieldLabel htmlFor={controlId}>
      {field.label}
      {field.required ? (
        <span className="ml-1 text-destructive">*</span>
      ) : (
        <span className="ml-1 text-text-3 text-xs">
          {t("attendees.fields.optional")}
        </span>
      )}
    </FieldLabel>
  );

  if (field.type === "CHECKBOX") {
    return (
      <Field orientation="horizontal" data-invalid={invalid}>
        <Checkbox
          id={controlId}
          checked={value === true}
          disabled={disabled}
          aria-invalid={invalid}
          onCheckedChange={(checked) => setValue(checked === true)}
        />
        <FieldLabel htmlFor={controlId} className="font-normal">
          {field.label}
          {field.required ? (
            <span className="ml-1 text-destructive">*</span>
          ) : null}
        </FieldLabel>
        <FieldError errors={errorList(error)} />
      </Field>
    );
  }

  if (field.type === "LONG_TEXT") {
    return (
      <Field data-invalid={invalid}>
        {label}
        <Textarea
          id={controlId}
          rows={3}
          disabled={disabled}
          aria-invalid={invalid}
          value={typeof value === "string" ? value : ""}
          onChange={(event) => setValue(event.currentTarget.value)}
        />
        {field.description ? (
          <FieldDescription>{field.description}</FieldDescription>
        ) : null}
        <FieldError errors={errorList(error)} />
      </Field>
    );
  }

  if (field.type === "SELECT") {
    const options = parseFieldOptions(field.options);
    const selected = typeof value === "string" ? value : "";
    const selectedLabel = options.find(
      (option) => option.value === selected,
    )?.label;
    return (
      <Field data-invalid={invalid}>
        {label}
        <Select
          value={selected || PLACEHOLDER}
          disabled={disabled}
          onValueChange={(next) => {
            if (next === null) return;
            setValue(next === PLACEHOLDER ? null : next);
          }}
        >
          <SelectTrigger id={controlId} aria-invalid={invalid}>
            <SelectValue>
              {selectedLabel ?? (
                <span className="text-muted-foreground">
                  {field.required ? "" : t("attendees.fields.optional")}
                </span>
              )}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {field.required ? null : (
              <SelectItem value={PLACEHOLDER}>
                {t("attendees.fields.optional")}
              </SelectItem>
            )}
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {field.description ? (
          <FieldDescription>{field.description}</FieldDescription>
        ) : null}
        <FieldError errors={errorList(error)} />
      </Field>
    );
  }

  if (field.type === "MULTI_SELECT") {
    const options = parseFieldOptions(field.options);
    const selected = new Set(Array.isArray(value) ? value : []);
    return (
      <Field data-invalid={invalid}>
        {label}
        <div className="divide-y divide-border-1 rounded-md border border-input bg-surface-2 px-3">
          {options.map((option) => {
            const optionId = `${controlId}-${option.value}`;
            return (
              <label
                key={option.value}
                htmlFor={optionId}
                className="flex cursor-pointer items-center gap-3 py-2.5 text-sm"
              >
                <Checkbox
                  id={optionId}
                  checked={selected.has(option.value)}
                  disabled={disabled}
                  onCheckedChange={() =>
                    dispatch({
                      type: "toggleMulti",
                      customFieldId: field.id,
                      option: option.value,
                    })
                  }
                />
                <span className="truncate">{option.label}</span>
              </label>
            );
          })}
        </div>
        {field.description ? (
          <FieldDescription>{field.description}</FieldDescription>
        ) : null}
        <FieldError errors={errorList(error)} />
      </Field>
    );
  }

  // text / email / phone / number / date all render a single-line input; the
  // model normalizes/validates per type, so the control only varies by HTML type.
  return (
    <Field data-invalid={invalid}>
      {label}
      <Input
        id={controlId}
        type={inputTypeFor(field.type)}
        disabled={disabled}
        aria-invalid={invalid}
        inputMode={field.type === "NUMBER" ? "decimal" : undefined}
        value={inputStringValue(value)}
        // Single-line inputs (incl. number) hold the raw string; the model
        // coerces/validates per type at submit, so typing stays natural.
        onChange={(event) => setValue(event.currentTarget.value)}
      />
      {field.description ? (
        <FieldDescription>{field.description}</FieldDescription>
      ) : null}
      <FieldError errors={errorList(error)} />
    </Field>
  );
};

const PLACEHOLDER = "__none__";

const inputTypeFor = (type: CustomFieldRecord["type"]): string => {
  switch (type) {
    case "EMAIL":
      return "email";
    case "NUMBER":
      return "number";
    case "DATE":
      return "date";
    case "PHONE":
      return "tel";
    default:
      return "text";
  }
};

const inputStringValue = (value: FieldValueState[string]): string => {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return "";
};

const errorList = (error: string | undefined): Array<{ message: string }> =>
  error ? [{ message: error }] : [];
