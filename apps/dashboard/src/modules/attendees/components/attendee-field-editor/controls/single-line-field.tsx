import { Field } from "@runsheet/ui/components/ui/field";
import { Input } from "@runsheet/ui/components/ui/input";
import { inputStringValue, inputTypeFor } from "../field-control-utils";
import {
  FieldDescriptionAndError,
  FieldLabelWithRequiredState,
  type FieldVariantProps,
} from "./shared";

export const SingleLineField = ({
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
