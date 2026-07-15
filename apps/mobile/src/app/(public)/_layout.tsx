import { Stack } from "expo-router";

// Auth gating lives in the root layout's Stack.Protected guards, so this
// navigator never swaps its tree mid-transition.
// Expo Router requires default exports for route files.
export default function PublicLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
