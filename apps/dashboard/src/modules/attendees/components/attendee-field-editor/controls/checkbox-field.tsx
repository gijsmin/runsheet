import { Checkbox } from "@runsheet/ui/components/ui/checkbox";
import {
  Field,
  FieldError,
  FieldLabel,
} from "@runsheet/ui/components/ui/field";
import { errorList } from "../field-control-utils";
import type { FieldVariantProps } from "./shared";

export const CheckboxField = ({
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
