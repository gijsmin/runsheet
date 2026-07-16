import { Stack } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import type { ThemePreference } from "@/theme/theme-preference";
import { useTheme } from "@/theme/theme-provider";
import { CONTENT_MAX_WIDTH } from "@/ui/layout/layout-class";
import { Screen } from "@/ui/screen";
import { Section } from "@/ui/section";
import { SegmentedControl } from "@/ui/segmented-control";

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
      <Screen maxContentWidth={CONTENT_MAX_WIDTH.form} scroll>
        <Section title="Theme">
          <View style={styles.control}>
            <SegmentedControl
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
        </Section>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  control: { padding: 16 },
});
