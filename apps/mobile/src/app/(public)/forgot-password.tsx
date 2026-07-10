import { StyleSheet, Text, View } from "react-native";

// Placeholder — full form lands with the Runsheet UI layer in phase 4.
// Expo Router requires default exports for route files.
export default function ForgotPasswordScreen() {
  return (
    <View style={styles.container}>
      <Text>Reset your password</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", flex: 1, justifyContent: "center" },
});
