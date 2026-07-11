import { Stack } from "expo-router";
import { Text } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { RunsheetScreen } from "@/ui/runsheet-screen";

// Placeholder — the SQLite-backed list lands in phase 7.
// Expo Router requires default exports for route files.
export default function AttendeesScreen() {
  const { theme } = useTheme();
  return (
    <>
      <Stack.Screen options={{ title: "Attendees" }} />
      <RunsheetScreen>
        <Text style={{ color: theme.colors.secondaryText }}>
          Attendee data arrives with the sync layer.
        </Text>
      </RunsheetScreen>
    </>
  );
}
