import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { fromDateValue, toDateValue } from "@/lib/date-value";
import { useTheme } from "@/theme/theme-provider";
import { Icon } from "./icon";
import { AppText } from "./text";

type DateFieldProps = {
  value: string | null;
  onChange: (value: string) => void;
  accessibilityLabel: string;
  placeholder?: string;
  invalid?: boolean;
};

const displayLabel = (value: string | null): string | null => {
  const date = fromDateValue(value);
  return date
    ? date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : null;
};

/**
 * Native date selection. iOS renders the inline calendar control; Android opens
 * the system dialog from the trigger row. Value stays a timezone-free
 * YYYY-MM-DD string (see date-value), so the device timezone never shifts the
 * chosen day.
 */
export const DateField = ({
  value,
  onChange,
  accessibilityLabel,
  placeholder = "Select a date",
  invalid = false,
}: DateFieldProps) => {
  const { theme } = useTheme();
  const [showIos, setShowIos] = useState(false);
  const current = fromDateValue(value) ?? new Date();
  const label = displayLabel(value);

  const open = () => {
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: current,
        mode: "date",
        onChange: (event, date) => {
          if (event.type === "set" && date) onChange(toDateValue(date));
        },
      });
    } else {
      setShowIos((prev) => !prev);
    }
  };

  return (
    <View>
      <Pressable
        accessibilityHint={label ?? placeholder}
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="button"
        onPress={open}
        style={({ pressed }) => [
          styles.trigger,
          {
            backgroundColor: pressed
              ? theme.colors.pressedRow
              : theme.colors.inputBackground,
            borderColor: invalid
              ? theme.colors.destructive
              : theme.colors.border,
            borderRadius: theme.radius.md,
          },
        ]}
      >
        <AppText color={label ? "text" : "mutedText"} variant="input">
          {label ?? placeholder}
        </AppText>
        <Icon name="calendar-outline" size="sm" />
      </Pressable>
      {showIos && Platform.OS === "ios" ? (
        <DateTimePicker
          display="inline"
          mode="date"
          onChange={(event, date) => {
            if (event.type === "set" && date) onChange(toDateValue(date));
          }}
          value={current}
        />
      ) : null}
    </View>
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
