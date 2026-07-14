import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { WorkspaceList } from "@/features/workspaces/components/workspace-list";
import { useTheme } from "@/theme/theme-provider";
import { Screen } from "@/ui/screen";

// Expo Router requires default exports for route files.
export default function WorkspaceSelectScreen() {
  const { theme } = useTheme();
  const router = useRouter();

  return (
    <Screen edges={["top", "left", "right"]} scroll>
      <View style={styles.header}>
        <Text
          accessibilityRole="header"
          style={{
            color: theme.colors.text,
            fontSize: theme.fontSize.title,
            fontWeight: "700",
          }}
        >
          Choose a workspace
        </Text>
        <Text style={{ color: theme.colors.secondaryText, marginTop: 4 }}>
          Attendee data is scoped to one workspace at a time.
        </Text>
      </View>
      <WorkspaceList onSelected={() => router.replace("/attendees")} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: 24, marginTop: 16 },
});
