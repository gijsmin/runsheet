import { StyleSheet, View } from "react-native";
import { DateField } from "@/ui/date-field";
import { FormField } from "@/ui/form-field";
import { SelectField } from "@/ui/select-field";
import { SelectableChip } from "@/ui/selectable-chip";
import { AppSwitch } from "@/ui/switch";
import { AppText } from "@/ui/text";
import { TextField } from "@/ui/text-field";
import type { StoredCustomField } from "../attendee.types";
import {
  customFieldOptions,
  isKnownCustomFieldType,
  pickerPresentation,
} from "../lib/attendee-form-model";

type CustomFieldInputProps = {
  definition: StoredCustomField;
  value: unknown;
  error?: string | undefined;
  onChange: (value: unknown) => void;
  /** Hairline under the row — all but the section's last field. */
  separator?: boolean;
};

/**
 * One input per CustomFieldType, driven entirely by the guestlist definition.
 * Single-line controls render as the same inline label/control rows as the
 * built-in Name/Email fields; only block controls (chips, long text) keep the
 * stacked label.
 */
export const CustomFieldInput = ({
  definition,
  value,
  error,
  onChange,
  separator = false,
}: CustomFieldInputProps) => {
  const label = definition.required
    ? `${definition.label} *`
    : definition.label;
  const type = definition.type.toUpperCase();

  if (!isKnownCustomFieldType(definition.type)) {
    return (
      <FormField label={label} separator={separator}>
        <AppText color="mutedText" variant="caption">
          This field type isn’t supported on this app yet. Edit it on the
          dashboard.
        </AppText>
      </FormField>
    );
  }

  if (type === "SELECT" || type === "MULTI_SELECT") {
    const options = customFieldOptions(definition);
    const selectedValues =
      type === "MULTI_SELECT"
        ? Array.isArray(value)
          ? (value as string[])
          : []
        : typeof value === "string"
          ? [value]
          : [];

    if (pickerPresentation(options.length) === "sheet") {
      return (
        <FormField error={error} inline label={label} separator={separator}>
          {type === "SELECT" ? (
            <SelectField
              accessibilityLabel={definition.label}
              invalid={Boolean(error)}
              mode="single"
              plain
              onChange={(next) => onChange(next)}
              options={options}
              title={definition.label}
              value={typeof value === "string" ? value : null}
            />
          ) : (
            <SelectField
              accessibilityLabel={definition.label}
              invalid={Boolean(error)}
              mode="multi"
              plain
              onChange={(next) => onChange(next)}
              options={options}
              title={definition.label}
              value={selectedValues}
            />
          )}
        </FormField>
      );
    }

    return (
      <FormField error={error} label={label} separator={separator}>
        <View style={styles.chips}>
          {options.map((option) => {
            const selected = selectedValues.includes(option.value);
            return (
              <SelectableChip
                key={option.value}
                label={option.label}
                onPress={() => {
                  if (type === "SELECT") {
                    onChange(selected ? undefined : option.value);
                  } else {
                    onChange(
                      selected
                        ? selectedValues.filter(
                            (entry) => entry !== option.value,
                          )
                        : [...selectedValues, option.value],
                    );
                  }
                }}
                role={type === "SELECT" ? "radio" : "checkbox"}
                selected={selected}
              />
            );
          })}
        </View>
      </FormField>
    );
  }

  if (type === "CHECKBOX") {
    const checked = value === true;
    return (
      <FormField error={error} inline label={label} separator={separator}>
        <View style={styles.switchRow}>
          <AppSwitch
            accessibilityLabel={definition.label}
            onValueChange={onChange}
            value={checked}
          />
        </View>
      </FormField>
    );
  }

  if (type === "DATE") {
    return (
      <FormField error={error} inline label={label} separator={separator}>
        <DateField
          accessibilityLabel={definition.label}
          invalid={Boolean(error)}
          onChange={(next) => onChange(next)}
          value={typeof value === "string" ? value : null}
        />
      </FormField>
    );
  }

  const keyboardType =
    type === "NUMBER"
      ? "numeric"
      : type === "EMAIL"
        ? "email-address"
        : type === "PHONE"
          ? "phone-pad"
          : "default";
  const multiline = type === "LONG_TEXT";

  const input = (
    <TextField
      accessibilityLabel={definition.label}
      autoCapitalize={type === "EMAIL" ? "none" : "sentences"}
      invalid={Boolean(error)}
      keyboardType={keyboardType}
      multiline={multiline}
      plain
      onChangeText={(text) => {
        if (type === "NUMBER") {
          const parsed = Number(text);
          onChange(
            text.trim().length === 0
              ? undefined
              : Number.isFinite(parsed)
                ? parsed
                : text,
          );
        } else {
          onChange(text.length === 0 ? undefined : text);
        }
      }}
      value={value === undefined || value === null ? "" : String(value)}
    />
  );

  // Long text needs the full row width; every other text input sits beside
  // its label like the built-in fields.
  if (multiline) {
    return (
      <FormField error={error} label={label} separator={separator}>
        {input}
      </FormField>
    );
  }
  return (
    <FormField error={error} inline label={label} separator={separator}>
      {input}
    </FormField>
  );
};

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  switchRow: { alignItems: "flex-end" },
});
