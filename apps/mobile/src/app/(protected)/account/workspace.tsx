import { Stack, useRouter } from "expo-router";
import { WorkspaceList } from "@/features/workspaces/components/workspace-list";
import { CONTENT_MAX_WIDTH } from "@/ui/layout/layout-class";
import { Screen } from "@/ui/screen";

// Expo Router requires default exports for route files.
export default function AccountWorkspaceScreen() {
  const router = useRouter();
  return (
    <>
      <Stack.Screen options={{ title: "Workspace" }} />
      <Screen maxContentWidth={CONTENT_MAX_WIDTH.form} scroll>
        <WorkspaceList onSelected={() => router.back()} />
      </Screen>
    </>
  );
}
