import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";

// Minimal functional screen — full account surface lands in phases 4 and 9.
// Expo Router requires default exports for route files.
export default function AccountScreen() {
  const { state, logout } = useAuth();
  const { workspace, clearActiveWorkspace } = useActiveWorkspace();

  const user = state.phase === "authenticated" ? state.user : null;

  return (
    <View style={styles.container}>
      <Text style={styles.name}>
        {user ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() : "—"}
      </Text>
      <Text>{user?.email ?? "Offline"}</Text>
      <Text>Workspace: {workspace?.name ?? "None"}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          clearActiveWorkspace();
          void logout();
        }}
        style={styles.button}
      >
        <Text style={styles.buttonLabel}>Log out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    backgroundColor: "#c2362f",
    borderRadius: 8,
    marginTop: 24,
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  buttonLabel: { color: "#ffffff", fontWeight: "600" },
  container: {
    alignItems: "center",
    flex: 1,
    gap: 8,
    justifyContent: "center",
  },
  name: { fontSize: 18, fontWeight: "700" },
});
