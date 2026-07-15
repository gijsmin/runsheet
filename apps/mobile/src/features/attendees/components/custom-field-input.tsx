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
};

/** One input per CustomFieldType, driven entirely by the guestlist definition. */
export const CustomFieldInput = ({
  definition,
  value,
  error,
  onChange,
}: CustomFieldInputProps) => {
  const label = definition.required
    ? `${definition.label} *`
    : definition.label;
  const type = definition.type.toUpperCase();

  if (!isKnownCustomFieldType(definition.type)) {
    return (
      <FormField label={label} separator>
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
        <FormField error={error} label={label} separator>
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
      <FormField error={error} label={label} separator>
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
      <FormField error={error} label={label} separator>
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
      <FormField error={error} label={label} separator>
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

  return (
    <FormField error={error} label={label} separator>
      <TextField
        accessibilityLabel={definition.label}
        autoCapitalize={type === "EMAIL" ? "none" : "sentences"}
        invalid={Boolean(error)}
        keyboardType={keyboardType}
        multiline={type === "LONG_TEXT"}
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
    </FormField>
  );
};

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  switchRow: { alignItems: "flex-start" },
});
