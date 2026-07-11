import { Stack, useRouter } from "expo-router";
import { WorkspaceList } from "@/features/workspaces/components/workspace-list";
import { RunsheetScreen } from "@/ui/runsheet-screen";

// Expo Router requires default exports for route files.
export default function AccountWorkspaceScreen() {
  const router = useRouter();
  return (
    <>
      <Stack.Screen options={{ title: "Workspace" }} />
      <RunsheetScreen scroll>
        <WorkspaceList onSelected={() => router.back()} />
      </RunsheetScreen>
    </>
  );
}
