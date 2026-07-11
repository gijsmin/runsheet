import { forwardRef } from "react";
import { StyleSheet, TextInput, type TextInputProps } from "react-native";
import { useTheme } from "@/theme/theme-provider";

export type RunsheetTextFieldProps = Pick<
  TextInputProps,
  | "value"
  | "onChangeText"
  | "onBlur"
  | "placeholder"
  | "autoCapitalize"
  | "autoComplete"
  | "autoCorrect"
  | "autoFocus"
  | "keyboardType"
  | "returnKeyType"
  | "secureTextEntry"
  | "onSubmitEditing"
  | "editable"
  | "accessibilityLabel"
  | "testID"
> & {
  invalid?: boolean;
};

/** Themed text input. Pair with RunsheetFormField for label + error display. */
export const RunsheetTextField = forwardRef<TextInput, RunsheetTextFieldProps>(
  ({ invalid = false, ...inputProps }, ref) => {
    const { theme } = useTheme();
    return (
      <TextInput
        ref={ref}
        placeholderTextColor={theme.colors.mutedText}
        {...inputProps}
        style={[
          styles.input,
          {
            backgroundColor: theme.colors.inputBackground,
            borderColor: invalid
              ? theme.colors.destructive
              : theme.colors.strongBorder,
            borderRadius: theme.radius.md,
            color: theme.colors.text,
            fontSize: theme.fontSize.body,
            minHeight: theme.controlHeight.md,
          },
        ]}
      />
    );
  },
);

RunsheetTextField.displayName = "RunsheetTextField";

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    paddingHorizontal: 12,
  },
});
