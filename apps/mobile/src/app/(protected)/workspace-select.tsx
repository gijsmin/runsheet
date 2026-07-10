import { useRouter } from "expo-router";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import {
  toSelectableWorkspaces,
  useActiveWorkspace,
} from "@/features/workspaces/active-workspace-provider";

// Minimal functional screen — restyled with the Runsheet UI layer in phase 4.
// Expo Router requires default exports for route files.
export default function WorkspaceSelectScreen() {
  const router = useRouter();
  const { memberships, setActiveWorkspace } = useActiveWorkspace();
  const workspaces = memberships ? toSelectableWorkspaces(memberships) : [];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Choose a workspace</Text>
      <FlatList
        data={workspaces}
        keyExtractor={(workspace) => workspace.id}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setActiveWorkspace(item);
              router.replace("/attendees");
            }}
            style={styles.row}
          >
            <Text style={styles.rowLabel}>{item.name}</Text>
          </Pressable>
        )}
      />
      {workspaces.length === 0 ? (
        <Text>No workspaces available for this account.</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24 },
  row: {
    borderColor: "rgba(0,0,0,0.09)",
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  rowLabel: { fontWeight: "600" },
  title: { fontSize: 20, fontWeight: "700", marginBottom: 16 },
});
