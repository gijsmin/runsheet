import Constants from "expo-constants";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useMutation } from "urql";
import { useAuth } from "@/auth/auth-provider";
import { MobileRequestPasswordReset } from "@/features/auth/graphql/operations";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import { useTheme } from "@/theme/theme-provider";
import { RunsheetDialog } from "@/ui/runsheet-dialog";
import { RunsheetIcon } from "@/ui/runsheet-icon";
import { RunsheetListRow } from "@/ui/runsheet-list-row";
import { RunsheetScreen } from "@/ui/runsheet-screen";
import { RunsheetSection } from "@/ui/runsheet-section";
import { RunsheetStatus } from "@/ui/runsheet-status";

const initialsOf = (
  firstName: string | null,
  lastName: string | null,
  email: string,
): string => {
  const first = firstName?.trim().charAt(0) ?? "";
  const last = lastName?.trim().charAt(0) ?? "";
  const joined = `${first}${last}`.toUpperCase();
  return joined.length > 0 ? joined : email.charAt(0).toUpperCase();
};

// Expo Router requires default exports for route files.
export default function AccountScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const { state, logout } = useAuth();
  const { workspace, clearActiveWorkspace } = useActiveWorkspace();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [resetRequested, setResetRequested] = useState(false);
  const [, requestReset] = useMutation(MobileRequestPasswordReset);

  const user = state.phase === "authenticated" ? state.user : null;
  const offline =
    state.phase === "authenticated" && state.connectivity === "offlineLocal";
  const appVersion = Constants.expoConfig?.version ?? "dev";

  const requestPasswordReset = async () => {
    if (!user || resetRequested) return;
    await requestReset({ input: { email: user.email } });
    setResetRequested(true);
  };

  const performLogout = () => {
    setConfirmLogout(false);
    clearActiveWorkspace();
    void logout();
  };

  return (
    <>
      <Stack.Screen options={{ title: "Account" }} />
      <RunsheetScreen scroll>
        <View style={styles.identity}>
          <View
            style={[
              styles.avatar,
              { backgroundColor: theme.colors.accentSubtle },
            ]}
          >
            <Text
              style={{
                color: theme.colors.accent,
                fontSize: theme.fontSize.heading,
                fontWeight: "700",
              }}
            >
              {user
                ? initialsOf(user.firstName, user.lastName, user.email)
                : "?"}
            </Text>
          </View>
          <Text
            style={{
              color: theme.colors.text,
              fontSize: theme.fontSize.heading,
              fontWeight: "600",
            }}
          >
            {user
              ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() ||
                user.email
              : "Offline"}
          </Text>
          {user ? (
            <Text style={{ color: theme.colors.secondaryText }}>
              {user.email}
            </Text>
          ) : null}
          {offline ? <RunsheetStatus kind="offline" label="Offline" /> : null}
        </View>

        <RunsheetSection title="Workspace">
          <RunsheetListRow
            onPress={() => router.push("/account/workspace")}
            right={<RunsheetIcon name="chevron-forward" size="sm" />}
            subtitle="Switch the active workspace"
            title={workspace?.name ?? "No workspace selected"}
          />
        </RunsheetSection>

        <RunsheetSection title="Preferences">
          <RunsheetListRow
            left={<RunsheetIcon name="contrast-outline" />}
            onPress={() => router.push("/account/appearance")}
            right={<RunsheetIcon name="chevron-forward" size="sm" />}
            title="Appearance"
          />
        </RunsheetSection>

        <RunsheetSection title="Security">
          <RunsheetListRow
            disabled={!user || resetRequested}
            left={<RunsheetIcon name="key-outline" />}
            onPress={() => void requestPasswordReset()}
            subtitle={
              resetRequested
                ? "Check your email for the reset link"
                : "Sends a reset link to your email"
            }
            title="Reset password"
          />
        </RunsheetSection>

        <RunsheetSection>
          <RunsheetListRow
            destructive
            left={
              <RunsheetIcon
                color={theme.colors.destructive}
                name="log-out-outline"
              />
            }
            onPress={() => setConfirmLogout(true)}
            title="Log out"
          />
          {__DEV__ ? (
            <RunsheetListRow
              left={<RunsheetIcon name="color-palette-outline" />}
              onPress={() => router.push("/account/gallery")}
              title="Component gallery (dev)"
            />
          ) : null}
        </RunsheetSection>

        <Text
          style={{
            color: theme.colors.mutedText,
            fontSize: theme.fontSize.small,
            textAlign: "center",
          }}
        >
          Runsheet {appVersion}
        </Text>
      </RunsheetScreen>

      <RunsheetDialog
        actions={[
          {
            label: "Log out",
            onPress: performLogout,
            variant: "destructive",
          },
          {
            label: "Cancel",
            onPress: () => setConfirmLogout(false),
            variant: "secondary",
          },
        ]}
        message="You can sign back in at any time."
        onDismiss={() => setConfirmLogout(false)}
        title="Log out of Runsheet?"
        visible={confirmLogout}
      />
    </>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: "center",
    borderRadius: 32,
    height: 64,
    justifyContent: "center",
    width: 64,
  },
  identity: {
    alignItems: "center",
    gap: 4,
    marginBottom: 24,
    marginTop: 8,
  },
});
