import { Stack } from "expo-router";
import { AppErrorBoundary } from "@/ui/app-error-boundary";

export const ErrorBoundary = AppErrorBoundary;

// Auth gating lives in the root layout's Stack.Protected guards. Returning a
// conditional <Redirect> here unmounted the whole navigator on auth flips and
// removed mounted screens mid-transition ("The screen ... was removed").
// Expo Router requires default exports for route files.
export default function ProtectedLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="workspace-select" />
    </Stack>
  );
}
