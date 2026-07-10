import { Redirect, Stack } from "expo-router";
import { useAuth } from "@/auth/auth-provider";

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
