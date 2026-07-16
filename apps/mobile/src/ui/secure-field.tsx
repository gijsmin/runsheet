import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { IconButton } from "./icon-button";
import { AppText } from "./text";
import { TextField, type TextFieldProps } from "./text-field";

type SecureFieldProps = Omit<
  TextFieldProps,
  "secureTextEntry" | "autoCapitalize" | "autoCorrect"
> & {
  /** "text" renders an accent Show/Hide label (login card); icon elsewhere. */
  toggle?: "icon" | "text";
};

/** Password input with a show/hide toggle. */
export const SecureField = ({
  toggle = "icon",
  ...props
}: SecureFieldProps) => {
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
        {toggle === "text" ? (
          <Pressable
            accessibilityLabel={visible ? "Hide password" : "Show password"}
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => setVisible((current) => !current)}
            style={styles.textToggle}
          >
            <AppText color="accentText" variant="secondaryBody">
              {visible ? "Hide" : "Show"}
            </AppText>
          </Pressable>
        ) : (
          <IconButton
            accessibilityLabel={visible ? "Hide password" : "Show password"}
            icon={visible ? "eye-off-outline" : "eye-outline"}
            onPress={() => setVisible((current) => !current)}
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { position: "relative" },
  field: { flexGrow: 1 },
  textToggle: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 16,
  },
  toggle: {
    bottom: 0,
    justifyContent: "center",
    position: "absolute",
    right: 0,
    top: 0,
  },
});
