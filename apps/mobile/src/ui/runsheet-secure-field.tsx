import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { RunsheetIconButton } from "./runsheet-icon-button";
import {
  RunsheetTextField,
  type RunsheetTextFieldProps,
} from "./runsheet-text-field";

type RunsheetSecureFieldProps = Omit<
  RunsheetTextFieldProps,
  "secureTextEntry" | "autoCapitalize" | "autoCorrect"
>;

/** Password input with a show/hide toggle. */
export const RunsheetSecureField = (props: RunsheetSecureFieldProps) => {
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.container}>
      <View style={styles.field}>
        <RunsheetTextField
          {...props}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={!visible}
        />
      </View>
      <View style={styles.toggle}>
        <RunsheetIconButton
          accessibilityLabel={visible ? "Hide password" : "Show password"}
          icon={visible ? "eye-off-outline" : "eye-outline"}
          onPress={() => setVisible((current) => !current)}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { position: "relative" },
  field: { flexGrow: 1 },
  toggle: { position: "absolute", right: 0, top: 0 },
});
