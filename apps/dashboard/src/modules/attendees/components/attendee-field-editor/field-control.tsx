import { useId } from "react";
import { CheckboxField } from "./controls/checkbox-field";
import { LongTextField } from "./controls/long-text-field";
import { MultiSelectField } from "./controls/multi-select-field";
import { SelectField } from "./controls/select-field";
import { SingleLineField } from "./controls/single-line-field";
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
