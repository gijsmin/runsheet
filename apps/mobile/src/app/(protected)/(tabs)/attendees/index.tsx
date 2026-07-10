import { StyleSheet, Text, View } from "react-native";

// Placeholder — the SQLite-backed list lands in phase 7.
// Expo Router requires default exports for route files.
export default function AttendeesScreen() {
  return (
    <View style={styles.container}>
      <Text>Attendees</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", flex: 1, justifyContent: "center" },
});
