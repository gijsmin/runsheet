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
import { useId } from "react";
import { parseFieldOptions } from "@/modules/attendees/lib/attendee-form-model";
import {
  errorList,
  inputStringValue,
  inputTypeFor,
  PLACEHOLDER,
} from "./field-control-utils";
import type { FieldControlProps } from "./types";

export const FieldControl = ({
  field,
  value,
  error,
  disabled,
  dispatch,
}: FieldControlProps) => {
  const controlId = useId();
  const invalid = error !== undefined;
  const setValue = (next: FieldControlProps["value"]) =>
    dispatch({ type: "set", customFieldId: field.id, value: next });

  if (field.type === "CHECKBOX") {
    return (
      <CheckboxField
        controlId={controlId}
        field={field}
        value={value}
        error={error}
        invalid={invalid}
        disabled={disabled}
        onChange={setValue}
      />
    );
  }

  if (field.type === "LONG_TEXT") {
    return (
      <LongTextField
        controlId={controlId}
        field={field}
        value={value}
        error={error}
        invalid={invalid}
        disabled={disabled}
        onChange={setValue}
      />
    );
  }

  if (field.type === "SELECT") {
    return (
      <SelectField
        controlId={controlId}
        field={field}
        value={value}
        error={error}
        invalid={invalid}
        disabled={disabled}
        onChange={setValue}
      />
    );
  }

  if (field.type === "MULTI_SELECT") {
    return (
      <MultiSelectField
        controlId={controlId}
        field={field}
        value={value}
        error={error}
        invalid={invalid}
        disabled={disabled}
        onToggle={(option) =>
          dispatch({
            type: "toggleMulti",
            customFieldId: field.id,
            option,
          })
        }
      />
    );
  }

  return (
    <SingleLineField
      controlId={controlId}
      field={field}
      value={value}
      error={error}
      invalid={invalid}
      disabled={disabled}
      onChange={setValue}
    />
  );
};

const FieldLabelWithRequiredState = ({
  field,
  htmlFor,
}: {
  field: FieldControlProps["field"];
  htmlFor: string;
}) => {
  const t = useTranslation();
  return (
    <FieldLabel htmlFor={htmlFor}>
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
};

const FieldDescriptionAndError = ({
  description,
  error,
}: {
  description: string | null | undefined;
  error: string | undefined;
}) => (
  <>
    {description ? <FieldDescription>{description}</FieldDescription> : null}
    <FieldError errors={errorList(error)} />
  </>
);

const CheckboxField = ({
  controlId,
  field,
  value,
  error,
  invalid,
  disabled,
  onChange,
}: FieldVariantProps & {
  onChange: (next: boolean) => void;
}) => (
  <Field orientation="horizontal" data-invalid={invalid}>
    <Checkbox
      id={controlId}
      checked={value === true}
      disabled={disabled}
      aria-invalid={invalid}
      onCheckedChange={(checked) => onChange(checked === true)}
    />
    <FieldLabel htmlFor={controlId} className="font-normal">
      {field.label}
      {field.required ? <span className="ml-1 text-destructive">*</span> : null}
    </FieldLabel>
    <FieldError errors={errorList(error)} />
  </Field>
);

const LongTextField = ({
  controlId,
  field,
  value,
  error,
  invalid,
  disabled,
  onChange,
}: FieldVariantProps & {
  onChange: (next: string) => void;
}) => (
  <Field data-invalid={invalid}>
    <FieldLabelWithRequiredState field={field} htmlFor={controlId} />
    <Textarea
      id={controlId}
      rows={3}
      disabled={disabled}
      aria-invalid={invalid}
      value={typeof value === "string" ? value : ""}
      onChange={(event) => onChange(event.currentTarget.value)}
    />
    <FieldDescriptionAndError description={field.description} error={error} />
  </Field>
);

const SelectField = ({
  controlId,
  field,
  value,
  error,
  invalid,
  disabled,
  onChange,
}: FieldVariantProps & {
  onChange: (next: string | null) => void;
}) => {
  const t = useTranslation();
  const options = parseFieldOptions(field.options);
  const selected = typeof value === "string" ? value : "";
  const selectedLabel = options.find(
    (option) => option.value === selected,
  )?.label;

  return (
    <Field data-invalid={invalid}>
      <FieldLabelWithRequiredState field={field} htmlFor={controlId} />
      <Select
        value={selected || PLACEHOLDER}
        disabled={disabled}
        onValueChange={(next) => {
          if (next === null) return;
          onChange(next === PLACEHOLDER ? null : next);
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
      <FieldDescriptionAndError description={field.description} error={error} />
    </Field>
  );
};

const MultiSelectField = ({
  controlId,
  field,
  value,
  error,
  invalid,
  disabled,
  onToggle,
}: FieldVariantProps & {
  onToggle: (option: string) => void;
}) => {
  const options = parseFieldOptions(field.options);
  const selected = new Set(Array.isArray(value) ? value : []);
  return (
    <Field data-invalid={invalid}>
      <FieldLabelWithRequiredState field={field} htmlFor={controlId} />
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
                onCheckedChange={() => onToggle(option.value)}
              />
              <span className="truncate">{option.label}</span>
            </label>
          );
        })}
      </div>
      <FieldDescriptionAndError description={field.description} error={error} />
    </Field>
  );
};

const SingleLineField = ({
  controlId,
  field,
  value,
  error,
  invalid,
  disabled,
  onChange,
}: FieldVariantProps & {
  onChange: (next: string) => void;
}) => (
  <Field data-invalid={invalid}>
    <FieldLabelWithRequiredState field={field} htmlFor={controlId} />
    <Input
      id={controlId}
      type={inputTypeFor(field.type)}
      disabled={disabled}
      aria-invalid={invalid}
      inputMode={field.type === "NUMBER" ? "decimal" : undefined}
      value={inputStringValue(value)}
      onChange={(event) => onChange(event.currentTarget.value)}
    />
    <FieldDescriptionAndError description={field.description} error={error} />
  </Field>
);

type FieldVariantProps = {
  controlId: string;
  field: FieldControlProps["field"];
  value: FieldControlProps["value"];
  error: string | undefined;
  invalid: boolean;
  disabled: boolean;
};
