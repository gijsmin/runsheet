import { Stack } from "expo-router";
import { AppErrorBoundary } from "@/ui/app-error-boundary";

export const ErrorBoundary = AppErrorBoundary;

// Anchors deep links (attendee detail, account) so back always lands on the list.
export const unstable_settings = {
  initialRouteName: "attendees/index",
};

// Auth gating lives in the root layout's Stack.Protected guards. Returning a
// conditional <Redirect> here unmounted the whole navigator on auth flips and
// removed mounted screens mid-transition ("The screen ... was removed").
// Expo Router requires default exports for route files.
export default function ProtectedLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="attendees/index" />
      <Stack.Screen
        name="attendees/create"
        options={{ presentation: "modal" }}
      />
      <Stack.Screen name="attendees/[attendeeId]/index" />
      <Stack.Screen
        name="attendees/[attendeeId]/edit"
        options={{ presentation: "modal" }}
      />
      <Stack.Screen name="account/index" />
      <Stack.Screen name="workspace-select" />
    </Stack>
  );
}
