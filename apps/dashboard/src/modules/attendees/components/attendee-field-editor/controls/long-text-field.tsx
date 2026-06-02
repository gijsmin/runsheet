import { Field } from "@runsheet/ui/components/ui/field";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import {
  FieldDescriptionAndError,
  FieldLabelWithRequiredState,
  type FieldVariantProps,
} from "./shared";

export const LongTextField = ({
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
