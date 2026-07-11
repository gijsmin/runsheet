import { Stack } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import type { ThemePreference } from "@/theme/theme-preference";
import { RunsheetScreen } from "@/ui/runsheet-screen";
import { RunsheetSection } from "@/ui/runsheet-section";
import { RunsheetSegmentedControl } from "@/ui/runsheet-segmented-control";

const OPTIONS: readonly { value: ThemePreference; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

// Expo Router requires default exports for route files.
export default function AppearanceScreen() {
  const { theme, preference, setPreference } = useTheme();

  return (
    <>
      <Stack.Screen options={{ title: "Appearance" }} />
      <RunsheetScreen scroll>
        <RunsheetSection title="Theme">
          <View style={styles.control}>
            <RunsheetSegmentedControl
              accessibilityLabel="Theme"
              onChange={setPreference}
              options={OPTIONS}
              value={preference}
            />
            <Text
              style={{
                color: theme.colors.mutedText,
                fontSize: theme.fontSize.caption,
                marginTop: 10,
              }}
            >
              System follows your device's appearance automatically.
            </Text>
          </View>
        </RunsheetSection>
      </RunsheetScreen>
    </>
  );
}

const styles = StyleSheet.create({
  control: { padding: 16 },
});
