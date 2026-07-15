import type { ReactNode } from "react";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "./button";
import { Icon } from "./icon";
import { ListRow } from "./list-row";
import { RunsheetSheet } from "./sheet";
import { AppText } from "./text";

export type SelectOption = {
  value: string;
  label: string;
  /** Second line — e.g. the real date beneath an internal date name. */
  description?: string;
  /** Leading identity mark (a guestlist bar, an item swatch). Colour is never the only signal. */
  marker?: ReactNode;
  /** Shown instead of the option being selectable; says why it can't be chosen. */
  disabledReason?: string;
};

type SelectFieldProps = {
  options: readonly SelectOption[];
  accessibilityLabel: string;
  title: string;
  placeholder?: string;
  invalid?: boolean;
  /** Borderless trigger row (marker + value + chevron) for the flat forms. */
  plain?: boolean;
} & (
  | { mode: "single"; value: string | null; onChange: (value: string) => void }
  | {
      mode: "multi";
      value: readonly string[];
      onChange: (value: string[]) => void;
    }
);

/** Names the choices rather than counting them, until the trigger would overflow. */
const MAX_NAMED = 3;

const selectedOptions = (props: SelectFieldProps): readonly SelectOption[] =>
  props.mode === "single"
    ? props.options.filter((option) => option.value === props.value)
    : // Filter the options, not the value, so the summary keeps a stable order
      // no matter which order the choices were tapped in.
      props.options.filter((option) => props.value.includes(option.value));

const summarize = (props: SelectFieldProps): string | null => {
  const selected = selectedOptions(props);
  if (selected.length === 0) return null;
  if (selected.length > MAX_NAMED) return `${selected.length} selected`;
  return selected.map((option) => option.label).join(", ");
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
  const [leadOption] = selectedOptions(props);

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
          props.plain ? styles.plainTrigger : styles.trigger,
          !props.plain && {
            backgroundColor: pressed
              ? theme.colors.pressedRow
              : theme.colors.inputBackground,
            borderColor: props.invalid
              ? theme.colors.destructive
              : theme.colors.border,
            borderRadius: theme.radius.md,
          },
          Boolean(props.plain) && pressed && { opacity: 0.6 },
        ]}
      >
        <View style={styles.triggerBody}>
          {leadOption?.marker ?? null}
          <AppText
            color={
              summary ? (props.invalid ? "destructive" : "text") : "mutedText"
            }
            numberOfLines={1}
            style={styles.triggerLabel}
            variant="input"
          >
            {summary ?? placeholder}
          </AppText>
        </View>
        <Icon
          color={theme.colors.mutedText}
          name={props.plain ? "chevron-forward" : "chevron-down"}
          size="sm"
        />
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
                disabled={Boolean(option.disabledReason)}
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
                {...(option.marker ? { left: option.marker } : {})}
                {...((option.disabledReason ?? option.description)
                  ? {
                      subtitle:
                        option.disabledReason ?? option.description ?? "",
                    }
                  : {})}
              />
            ))}
          </View>
        </ScrollView>
      </RunsheetSheet>
    </>
  );
};

const styles = StyleSheet.create({
  plainTrigger: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 28,
  },
  trigger: {
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 44,
    paddingHorizontal: 12,
  },
  triggerBody: {
    alignItems: "center",
    flex: 1,
    flexDirection: "row",
    gap: 8,
  },
  triggerLabel: { flexShrink: 1 },
});
