import { Stack, useRouter } from "expo-router";
import { WorkspaceList } from "@/features/workspaces/components/workspace-list";
import { Screen } from "@/ui/screen";

// Expo Router requires default exports for route files.
export default function AccountWorkspaceScreen() {
  const router = useRouter();
  return (
    <>
      <Stack.Screen options={{ title: "Workspace" }} />
      <Screen scroll>
        <WorkspaceList onSelected={() => router.back()} />
      </Screen>
    </>
  );
}
