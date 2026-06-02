import { useTranslation } from "@runsheet/i18n";
import { Field } from "@runsheet/ui/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { parseFieldOptions } from "@/modules/attendees/lib/attendee-form-model";
import { PLACEHOLDER } from "../field-control-utils";
import {
  FieldDescriptionAndError,
  FieldLabelWithRequiredState,
  type FieldVariantProps,
} from "./shared";

export const SelectField = ({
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
