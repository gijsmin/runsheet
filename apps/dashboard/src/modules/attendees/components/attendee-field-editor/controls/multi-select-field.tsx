import { Checkbox } from "@runsheet/ui/components/ui/checkbox";
import { Field } from "@runsheet/ui/components/ui/field";
import { parseFieldOptions } from "@/modules/attendees/lib/attendee-form-model";
import {
  FieldDescriptionAndError,
  FieldLabelWithRequiredState,
  type FieldVariantProps,
} from "./shared";

export const MultiSelectField = ({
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
