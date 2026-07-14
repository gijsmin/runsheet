import { Pressable, StyleSheet, Switch, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { DateField } from "@/ui/date-field";
import { FormField } from "@/ui/form-field";
import { SelectField } from "@/ui/select-field";
import { TextField } from "@/ui/text-field";
import { AppText } from "@/ui/text";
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

type OptionChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  role: "checkbox" | "radio";
};

const OptionChip = ({ label, selected, onPress, role }: OptionChipProps) => {
  const { theme } = useTheme();
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole={role}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: selected
            ? theme.colors.accentSubtle
            : theme.colors.subtleSurface,
          borderColor: selected ? theme.colors.accent : theme.colors.border,
          borderRadius: theme.radius.md,
        },
      ]}
    >
      <AppText
        color={selected ? "accentText" : "secondaryText"}
        variant="status"
      >
        {label}
      </AppText>
    </Pressable>
  );
};

/** One input per CustomFieldType, driven entirely by the guestlist definition. */
export const CustomFieldInput = ({
  definition,
  value,
  error,
  onChange,
}: CustomFieldInputProps) => {
  const { theme } = useTheme();
  const label = definition.required
    ? `${definition.label} *`
    : definition.label;
  const type = definition.type.toUpperCase();

  if (!isKnownCustomFieldType(definition.type)) {
    return (
      <FormField label={label}>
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
        <FormField error={error} label={label}>
          {type === "SELECT" ? (
            <SelectField
              accessibilityLabel={definition.label}
              invalid={Boolean(error)}
              mode="single"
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
      <FormField error={error} label={label}>
        <View style={styles.chips}>
          {options.map((option) => {
            const selected = selectedValues.includes(option.value);
            return (
              <OptionChip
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
                selected={selected}
                role={type === "SELECT" ? "radio" : "checkbox"}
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
      <FormField error={error} label={label}>
        <Switch
          accessibilityLabel={definition.label}
          accessibilityRole="switch"
          accessibilityState={{ checked }}
          onValueChange={onChange}
          trackColor={{ true: theme.colors.accent }}
          value={checked}
        />
      </FormField>
    );
  }

  if (type === "DATE") {
    return (
      <FormField error={error} label={label}>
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
    <FormField error={error} label={label}>
      <TextField
        accessibilityLabel={definition.label}
        autoCapitalize={type === "EMAIL" ? "none" : "sentences"}
        invalid={Boolean(error)}
        keyboardType={keyboardType}
        multiline={type === "LONG_TEXT"}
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
  chip: {
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
