import { Redirect, Stack } from "expo-router";
import { useAuth } from "@/auth/auth-provider";
import { AppErrorBoundary } from "@/ui/app-error-boundary";

export const ErrorBoundary = AppErrorBoundary;

// Expo Router requires default exports for route files.
export default function ProtectedLayout() {
  const { state } = useAuth();
  if (state.phase !== "authenticated") return <Redirect href="/login" />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="workspace-select" />
    </Stack>
  );
}
