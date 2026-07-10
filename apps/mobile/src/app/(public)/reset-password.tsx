import { useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

// Placeholder — full form lands with the Runsheet UI layer in phase 4.
// Reachable via runsheet://reset-password?token=…
// Expo Router requires default exports for route files.
export default function ResetPasswordScreen() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  return (
    <View style={styles.container}>
      <Text>{token ? "Choose a new password" : "Reset link is invalid"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", flex: 1, justifyContent: "center" },
});
