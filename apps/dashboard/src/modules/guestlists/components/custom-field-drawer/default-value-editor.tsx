import { Checkbox } from "@runsheet/ui/components/ui/checkbox";
import {
  Field,
  FieldDescription,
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
import {
  formatMultiSelectDefaultValue,
  getDefaultValueOptionLabels,
  parseMultiSelectDefaultLabels,
} from "@/modules/guestlists/lib/custom-field-default-value";
import type {
  FieldType,
  OptionDraft,
} from "@/modules/guestlists/lib/guestlist-form";

type DefaultValueEditorProps = {
  type: FieldType;
  options: readonly OptionDraft[];
  value: string;
  disabled: boolean;
  invalid: boolean;
  placeholder: string;
  helpText: string;
  noneLabel: string;
  onChange: (next: string) => void;
  error: string | undefined;
};

const NONE_VALUE = "__none__";

/** Edits the type-specific default value for a custom field draft. */
export const DefaultValueEditor = ({
  type,
  options,
  value,
  disabled,
  invalid,
  placeholder,
  helpText,
  noneLabel,
  onChange,
  error,
}: DefaultValueEditorProps) => {
  if (type === "SELECT") {
    const usableLabels = getDefaultValueOptionLabels(options);
    return (
      <Field data-invalid={invalid}>
        <Select
          value={value || NONE_VALUE}
          disabled={disabled}
          onValueChange={(next) => {
            if (next === null) return;
            onChange(next === NONE_VALUE ? "" : next);
          }}
        >
          <SelectTrigger id="custom-field-default-value" aria-invalid={invalid}>
            <SelectValue>{value || noneLabel}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE_VALUE}>{noneLabel}</SelectItem>
            {usableLabels.map((label) => (
              <SelectItem key={label} value={label}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <DefaultValueHelp error={error} helpText={helpText} />
      </Field>
    );
  }

  if (type === "MULTI_SELECT") {
    const usableLabels = getDefaultValueOptionLabels(options);
    const selected = parseMultiSelectDefaultLabels(value);
    return (
      <Field data-invalid={invalid}>
        <div className="divide-y divide-border-1 rounded-md bg-surface-2 px-3">
          {usableLabels.map((label) => {
            const checked = selected.has(label);
            const id = `custom-field-default-${label}`;
            return (
              <label
                key={label}
                htmlFor={id}
                className="flex cursor-pointer items-center gap-3 py-2.5 text-sm"
              >
                <Checkbox
                  id={id}
                  checked={checked}
                  disabled={disabled}
                  onCheckedChange={(next) => {
                    const nextSelected = new Set(selected);
                    if (next === true) nextSelected.add(label);
                    else nextSelected.delete(label);
                    onChange(
                      formatMultiSelectDefaultValue({
                        optionLabels: usableLabels,
                        selectedLabels: nextSelected,
                      }),
                    );
                  }}
                />
                <span className="truncate">{label}</span>
              </label>
            );
          })}
        </div>
        <DefaultValueHelp error={error} helpText={helpText} />
      </Field>
    );
  }

  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor="custom-field-default-value">
        {placeholder}
      </FieldLabel>
      <Input
        value={value}
        id="custom-field-default-value"
        disabled={disabled}
        placeholder={placeholder}
        aria-invalid={invalid}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      <DefaultValueHelp error={error} helpText={helpText} />
    </Field>
  );
};

const DefaultValueHelp = ({
  error,
  helpText,
}: {
  error: string | undefined;
  helpText: string;
}) =>
  error ? (
    <p className="text-destructive text-xs">{error}</p>
  ) : (
    <FieldDescription>{helpText}</FieldDescription>
  );
