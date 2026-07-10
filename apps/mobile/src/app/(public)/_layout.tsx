import { Redirect, Stack } from "expo-router";
import { useAuth } from "@/auth/auth-provider";

// Expo Router requires default exports for route files.
export default function PublicLayout() {
  const { state } = useAuth();
  if (state.phase === "authenticated") return <Redirect href="/" />;

  return <Stack screenOptions={{ headerShown: false }} />;
}
