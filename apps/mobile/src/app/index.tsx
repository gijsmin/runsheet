import { Redirect } from "expo-router";
import { useAuth } from "@/auth/auth-provider";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";

// Expo Router requires default exports for route files.
export default function Index() {
  const { state } = useAuth();
  const { workspace } = useActiveWorkspace();

  if (state.phase === "loading") return null;
  if (state.phase === "unauthenticated") return <Redirect href="/login" />;
  if (!workspace) return <Redirect href="/workspace-select" />;
  return <Redirect href="/attendees" />;
}
