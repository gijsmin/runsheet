import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { Provider as UrqlProvider } from "urql";
import { AuthProvider, useAuth } from "@/auth/auth-provider";
import { restoreSession } from "@/auth/session-store";
import { getDb, initializeDb } from "@/db/client";
import { DbProvider } from "@/db/provider";
import { LocalStorageRecovery } from "@/db/recovery";
import { ActiveWorkspaceProvider } from "@/features/workspaces/active-workspace-provider";
import { getUrqlClient, onUrqlClientReset } from "@/lib/urql-client";
import { initSentry, wrapRoot } from "@/observability/sentry";
import { SyncTriggers } from "@/sync/sync-triggers";
import { NavigationThemeBridge } from "@/theme/navigation-theme";
import { ThemeProvider } from "@/theme/theme-provider";
import { AppErrorBoundary } from "@/ui/app-error-boundary";

export const ErrorBoundary = AppErrorBoundary;

// Keep the native splash visible until session restoration and the auth
// bootstrap have settled — protected content must never flash beforehand.
void SplashScreen.preventAutoHideAsync();
initSentry();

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

/**
 * The always-mounted root navigator. Auth transitions flip the Stack.Protected
 * guards instead of swapping navigator trees — conditional trees unmounted the
 * whole (protected) subtree mid-transition and removed mounted screens ("The
 * screen '[attendeeId]/index' was removed"). SplashGate keeps this unmounted
 * until the auth phase is known, so guards never flip during boot.
 * `reset-password` stays outside both guards: its deep link must work signed
 * in or out.
 */
const RootNavigator = () => {
  const { state } = useAuth();
  const authenticated = state.phase === "authenticated";

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="reset-password" />
      <Stack.Protected guard={authenticated}>
        <Stack.Screen name="(protected)" />
      </Stack.Protected>
      <Stack.Protected guard={!authenticated}>
        <Stack.Screen name="(public)" />
      </Stack.Protected>
    </Stack>
  );
};

// Expo Router requires default exports for route files.
function RootLayout() {
  const [boot, setBoot] = useState<
    | { phase: "loading" }
    | { phase: "ready" }
    | { phase: "error"; source: "database" | "session" }
  >({ phase: "loading" });
  const [client, setClient] = useState(getUrqlClient);
  const bootGeneration = useRef(0);

  const startBoot = useCallback(() => {
    const generation = bootGeneration.current + 1;
    bootGeneration.current = generation;
    setBoot({ phase: "loading" });
    void initializeDb()
      .then(restoreSession)
      .then(() => {
        if (bootGeneration.current === generation) setBoot({ phase: "ready" });
      })
      .catch(() => {
        if (bootGeneration.current !== generation) return;
        // initializeDb is deliberately first, so getDb tells us which recovery
        // action is safe without inspecting or exposing the underlying error.
        try {
          getDb();
          setBoot({ phase: "error", source: "session" });
        } catch {
          setBoot({ phase: "error", source: "database" });
        }
      });
  }, []);

  useEffect(() => {
    startBoot();
    return () => {
      bootGeneration.current += 1;
    };
  }, [startBoot]);

  useEffect(() => onUrqlClientReset(setClient), []);

  if (boot.phase === "loading") return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <ThemeProvider>
          {boot.phase === "error" ? (
            <LocalStorageRecovery
              canReset={boot.source === "database"}
              onRetry={startBoot}
            />
          ) : (
            <NavigationThemeBridge>
              <DbProvider>
                <UrqlProvider value={client}>
                  <AuthProvider>
                    <ActiveWorkspaceProvider>
                      <SyncTriggers />
                      <SplashGate>
                        <RootNavigator />
                      </SplashGate>
                    </ActiveWorkspaceProvider>
                  </AuthProvider>
                </UrqlProvider>
              </DbProvider>
            </NavigationThemeBridge>
          )}
        </ThemeProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

export default wrapRoot(RootLayout);
