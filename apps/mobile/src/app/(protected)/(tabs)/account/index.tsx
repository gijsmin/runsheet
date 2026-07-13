import Constants from "expo-constants";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useMutation } from "urql";
import { useAuth } from "@/auth/auth-provider";
import { getDb } from "@/db/client";
import { wipeAllLocalData } from "@/db/maintenance";
import { useLocalQuery } from "@/db/use-local-query";
import { seedLocalAttendees } from "@/dev/seed-local-attendees";
import { describeLogoutRisk } from "@/features/account/lib/logout-guard";
import { useEventGuestlists } from "@/features/attendees/hooks/use-event-guestlists";
import { RequestPasswordReset } from "@/features/auth/graphql/operations";
import { useActiveEvent } from "@/features/events/hooks/use-active-event";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import { clearBackoffs, countOutbox } from "@/sync/outbox-repository";
import { runSync } from "@/sync/sync-coordinator";
import { useSyncStatus } from "@/sync/sync-status-store";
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
  const { activeEvent } = useActiveEvent();
  const syncStatus = useSyncStatus();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [resetRequested, setResetRequested] = useState(false);
  const [, requestReset] = useMutation(RequestPasswordReset);

  const user = state.phase === "authenticated" ? state.user : null;
  const offline =
    state.phase === "authenticated" && state.connectivity === "offlineLocal";
  const appVersion = Constants.expoConfig?.version ?? "dev";
  const activeMembership =
    state.phase === "authenticated"
      ? (state.memberships?.find(
          (membership) => membership.workspace.id === workspace?.id,
        ) ?? null)
      : null;

  const requestPasswordReset = async () => {
    if (!user || resetRequested) return;
    await requestReset({ input: { email: user.email } });
    setResetRequested(true);
  };

  const outboxCounts = useLocalQuery(
    (db) =>
      countOutbox(db, {
        ...(user ? { accountId: user.id } : {}),
        ...(workspace ? { workspaceId: workspace.id } : {}),
      }),
    [user?.id, workspace?.id],
    ["outbox"],
  );
  const logoutRisk = describeLogoutRisk({
    pending: outboxCounts.data?.pending ?? 0,
    failed:
      (outboxCounts.data?.failed ?? 0) + (outboxCounts.data?.needsReview ?? 0),
  });

  const performLogout = (discardLocalData: boolean) => {
    setConfirmLogout(false);
    if (discardLocalData) wipeAllLocalData(getDb());
    clearActiveWorkspace();
    void logout();
  };

  const devGuestlists = useEventGuestlists(
    __DEV__ ? (activeEvent?.id ?? null) : null,
  );
  const seedPerformanceDataset = () => {
    const guestlist = devGuestlists[0];
    if (!user || !workspace || !activeEvent || !guestlist) return;
    seedLocalAttendees({
      accountId: user.id,
      workspaceId: workspace.id,
      eventId: activeEvent.id,
      guestlistId: guestlist.id,
      guestlistName: guestlist.name,
      count: 5_000,
    });
  };

  const syncNow = () => {
    setConfirmLogout(false);
    if (!workspace || !user) return;
    clearBackoffs(getDb());
    void runSync(
      {
        accountId: user.id,
        workspaceId: workspace.id,
        workspaceSlug: workspace.slug,
        eventId: null,
      },
      "manual",
    );
  };

  const logoutActions = logoutRisk.requiresChoice
    ? ([
        { label: "Sync now", onPress: syncNow, variant: "primary" },
        {
          label: "Log out and keep local changes",
          onPress: () => performLogout(false),
          variant: "secondary",
        },
        {
          label: "Discard pending changes and log out",
          onPress: () => performLogout(true),
          variant: "destructive",
        },
        {
          label: "Cancel",
          onPress: () => setConfirmLogout(false),
          variant: "ghost",
        },
      ] as const)
    : ([
        {
          label: "Log out",
          onPress: () => performLogout(false),
          variant: "destructive",
        },
        {
          label: "Cancel",
          onPress: () => setConfirmLogout(false),
          variant: "secondary",
        },
      ] as const);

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
                color: theme.colors.accentText,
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
          <RunsheetListRow
            separator
            subtitle={activeMembership?.role.name ?? "Unavailable offline"}
            title="Role"
          />
          <RunsheetListRow
            separator
            subtitle={activeEvent?.name ?? "None selected"}
            title="Selected event"
          />
          <RunsheetListRow
            subtitle={
              syncStatus.lastSyncAt
                ? new Date(syncStatus.lastSyncAt).toLocaleString()
                : "Never"
            }
            title="Last sync"
          />
        </RunsheetSection>

        <RunsheetSection title="Preferences">
          <RunsheetListRow
            left={<RunsheetIcon name="contrast-outline" />}
            onPress={() => router.push("/account/appearance")}
            right={<RunsheetIcon name="chevron-forward" size="sm" />}
            separator
            title="Appearance"
          />
          <RunsheetListRow
            left={<RunsheetIcon name="sync-outline" />}
            onPress={() => router.push("/account/sync")}
            right={<RunsheetIcon name="chevron-forward" size="sm" />}
            subtitle={`${outboxCounts.data?.pending ?? 0} pending · ${(outboxCounts.data?.failed ?? 0) + (outboxCounts.data?.needsReview ?? 0)} failed`}
            title="Sync"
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
            <>
              <RunsheetListRow
                left={<RunsheetIcon name="color-palette-outline" />}
                onPress={() => router.push("/account/gallery")}
                separator
                title="Component gallery (dev)"
              />
              <RunsheetListRow
                left={<RunsheetIcon name="flask-outline" />}
                onPress={seedPerformanceDataset}
                subtitle="Adds 5,000 synthetic attendees to the active event"
                title="Seed performance dataset (dev)"
              />
            </>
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
        actions={logoutActions}
        message={
          logoutRisk.requiresChoice
            ? logoutRisk.message
            : "You can sign back in at any time."
        }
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
