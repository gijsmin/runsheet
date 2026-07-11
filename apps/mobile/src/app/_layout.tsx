import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { type ReactNode, useEffect, useState } from "react";
import { Provider as UrqlProvider } from "urql";
import { AuthProvider, useAuth } from "@/auth/auth-provider";
import { restoreSession } from "@/auth/session-store";
import { DbProvider } from "@/db/provider";
import { ActiveWorkspaceProvider } from "@/features/workspaces/active-workspace-provider";
import { getUrqlClient, onUrqlClientReset } from "@/lib/urql-client";
import { SyncTriggers } from "@/sync/sync-triggers";
import { NavigationThemeBridge } from "@/theme/navigation-theme";
import { ThemeProvider } from "@/theme/theme-provider";

// Keep the native splash visible until session restoration and the auth
// bootstrap have settled — protected content must never flash beforehand.
void SplashScreen.preventAutoHideAsync();

/** Hides the splash once the auth phase is known; renders nothing until then. */
const SplashGate = ({ children }: { children: ReactNode }) => {
  const { state } = useAuth();
  const ready = state.phase !== "loading";

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  return children;
};

// Expo Router requires default exports for route files.
export default function RootLayout() {
  const [sessionRestored, setSessionRestored] = useState(false);
  const [client, setClient] = useState(getUrqlClient);

  useEffect(() => {
    void restoreSession().finally(() => setSessionRestored(true));
    return onUrqlClientReset(setClient);
  }, []);

  if (!sessionRestored) return null;

  return (
    <ThemeProvider>
      <NavigationThemeBridge>
        <DbProvider>
          <UrqlProvider value={client}>
            <AuthProvider>
              <ActiveWorkspaceProvider>
                <SyncTriggers />
                <SplashGate>
                  <Stack screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="index" />
                    <Stack.Screen name="(public)" />
                    <Stack.Screen name="(protected)" />
                  </Stack>
                </SplashGate>
              </ActiveWorkspaceProvider>
            </AuthProvider>
          </UrqlProvider>
        </DbProvider>
      </NavigationThemeBridge>
    </ThemeProvider>
  );
}
