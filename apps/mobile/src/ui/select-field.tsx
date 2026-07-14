import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "./button";
import { Icon } from "./icon";
import { ListRow } from "./list-row";
import { RunsheetSheet } from "./sheet";
import { AppText } from "./text";

export type SelectOption = { value: string; label: string };

type SelectFieldProps = {
  options: readonly SelectOption[];
  accessibilityLabel: string;
  title: string;
  placeholder?: string;
  invalid?: boolean;
} & (
  | { mode: "single"; value: string | null; onChange: (value: string) => void }
  | {
      mode: "multi";
      value: readonly string[];
      onChange: (value: string[]) => void;
    }
);

const summarize = (props: SelectFieldProps): string | null => {
  if (props.mode === "single") {
    return (
      props.options.find((option) => option.value === props.value)?.label ??
      null
    );
  }
  if (props.value.length === 0) return null;
  if (props.value.length === 1) {
    return (
      props.options.find((option) => option.value === props.value[0])?.label ??
      "1 selected"
    );
  }
  return `${props.value.length} selected`;
};

/**
 * Sheet-backed picker for option sets too long for inline chips. Single mode
 * closes on choice; multi mode toggles and confirms with Done. Backed by
 * RunsheetSheet so long lists scroll under the system material.
 */
export const SelectField = (props: SelectFieldProps) => {
  const { theme } = useTheme();
  const [open, setOpen] = useState(false);
  const summary = summarize(props);
  const placeholder = props.placeholder ?? "Select";

  const isSelected = (value: string) =>
    props.mode === "single"
      ? props.value === value
      : props.value.includes(value);

  const toggle = (value: string) => {
    if (props.mode === "single") {
      props.onChange(value);
      setOpen(false);
      return;
    }
    props.onChange(
      props.value.includes(value)
        ? props.value.filter((entry) => entry !== value)
        : [...props.value, value],
    );
  };

  return (
    <>
      <Pressable
        accessibilityHint={summary ?? placeholder}
        accessibilityLabel={props.accessibilityLabel}
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.trigger,
          {
            backgroundColor: pressed
              ? theme.colors.pressedRow
              : theme.colors.inputBackground,
            borderColor: props.invalid
              ? theme.colors.destructive
              : theme.colors.border,
            borderRadius: theme.radius.md,
          },
        ]}
      >
        <AppText color={summary ? "text" : "mutedText"} variant="input">
          {summary ?? placeholder}
        </AppText>
        <Icon name="chevron-down" size="sm" />
      </Pressable>

      <RunsheetSheet
        footer={
          props.mode === "multi" ? (
            <Button label="Done" onPress={() => setOpen(false)} />
          ) : undefined
        }
        onClose={() => setOpen(false)}
        title={props.title}
        visible={open}
      >
        <ScrollView keyboardShouldPersistTaps="handled">
          <View style={{ paddingHorizontal: theme.layout.screenInsetH }}>
            {props.options.map((option, index) => (
              <ListRow
                accessibilityRole={
                  props.mode === "single" ? "radio" : "checkbox"
                }
                key={option.value}
                onPress={() => toggle(option.value)}
                right={
                  isSelected(option.value) ? (
                    <Icon color={theme.colors.accentText} name="checkmark" />
                  ) : undefined
                }
                selected={isSelected(option.value)}
                separator={index < props.options.length - 1}
                title={option.label}
              />
            ))}
          </View>
        </ScrollView>
      </RunsheetSheet>
    </>
  );
};

const styles = StyleSheet.create({
  trigger: {
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 44,
    paddingHorizontal: 12,
  },
});
