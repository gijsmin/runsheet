import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { RunsheetFormField } from "@/ui/runsheet-form-field";
import { RunsheetTextField } from "@/ui/runsheet-text-field";
import type { StoredCustomField } from "../attendee.types";
import { customFieldOptions } from "../lib/attendee-form-model";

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
      <Text
        style={{
          color: selected
            ? theme.colors.accentText
            : theme.colors.secondaryText,
          fontSize: theme.fontSize.caption,
          fontWeight: selected ? "600" : "400",
        }}
      >
        {label}
      </Text>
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
    return (
      <RunsheetFormField error={error} label={label}>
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
      </RunsheetFormField>
    );
  }

  if (type === "CHECKBOX") {
    const checked = value === true;
    return (
      <RunsheetFormField error={error} label={label}>
        <Switch
          accessibilityLabel={definition.label}
          accessibilityRole="switch"
          accessibilityState={{ checked }}
          onValueChange={onChange}
          trackColor={{ true: theme.colors.accent }}
          value={checked}
        />
      </RunsheetFormField>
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
    <RunsheetFormField error={error} label={label}>
      <RunsheetTextField
        accessibilityLabel={definition.label}
        autoCapitalize={type === "EMAIL" ? "none" : "sentences"}
        invalid={Boolean(error)}
        keyboardType={keyboardType}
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
        placeholder={type === "DATE" ? "YYYY-MM-DD" : undefined}
        value={value === undefined || value === null ? "" : String(value)}
      />
    </RunsheetFormField>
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
