import { StyleSheet, Text, View } from "react-native";

// Placeholder until the auth/navigation shell lands (phase 3).
export default function Index() {
  return (
    <View style={styles.container}>
      <Text>Runsheet</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
  },
});
