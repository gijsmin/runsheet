import { Redirect, Stack, usePathname } from "expo-router";
import { useAuth } from "@/auth/auth-provider";

// Expo Router requires default exports for route files.
export default function PublicLayout() {
  const { state } = useAuth();
  const pathname = usePathname();
  if (state.phase === "authenticated" && pathname !== "/reset-password") {
    return <Redirect href="/" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
