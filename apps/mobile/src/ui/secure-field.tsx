import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { IconButton } from "./icon-button";
import { TextField, type TextFieldProps } from "./text-field";

type SecureFieldProps = Omit<
  TextFieldProps,
  "secureTextEntry" | "autoCapitalize" | "autoCorrect"
>;

/** Password input with a show/hide toggle. */
export const SecureField = (props: SecureFieldProps) => {
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.container}>
      <View style={styles.field}>
        <TextField
          {...props}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={!visible}
        />
      </View>
      <View style={styles.toggle}>
        <IconButton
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
