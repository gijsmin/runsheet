import Constants from "expo-constants";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { useMutation } from "urql";
import { useAuth } from "@/auth/auth-provider";
import { savedDataSummary } from "@/copy/sync-copy";
import { getDb } from "@/db/client";
import { wipeAllLocalData } from "@/db/maintenance";
import { useLocalQuery } from "@/db/use-local-query";
import { seedLocalAttendees } from "@/dev/seed-local-attendees";
import { describeLogoutRisk } from "@/features/account/lib/logout-guard";
import { useEventGuestlists } from "@/features/attendees/hooks/use-event-guestlists";
import { RequestPasswordReset } from "@/features/auth/graphql/operations";
import { useActiveEvent } from "@/features/events/hooks/use-active-event";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import { fromCombinedError, isAppError, userMessage } from "@/lib/app-error";
import { formatRelativeTime } from "@/lib/format-relative-time";
import { clearBackoffs, countOutbox } from "@/sync/outbox-repository";
import { runSync } from "@/sync/sync-coordinator";
import { isConnected, useSyncStatus } from "@/sync/sync-status-store";
import { useTheme } from "@/theme/theme-provider";
import { DeliveryStatus } from "@/ui/delivery-status";
import { Dialog } from "@/ui/dialog";
import { Icon } from "@/ui/icon";
import { ListRow } from "@/ui/list-row";
import { Screen } from "@/ui/screen";
import { Section } from "@/ui/section";
import { Status } from "@/ui/status";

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
  const [resetError, setResetError] = useState<string | null>(null);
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
    setResetError(null);
    const result = await requestReset({ input: { email: user.email } });
    if (result.error) {
      setResetError(userMessage(fromCombinedError(result.error)));
      return;
    }
    setResetRequested(true);
  };

  const outboxCounts = useLocalQuery(
    (db) =>
      user
        ? countOutbox(db, { accountId: user.id })
        : { pending: 0, failed: 0, needsReview: 0 },
    [user?.id],
    ["outbox"],
  );
  const pendingCount = outboxCounts.data?.pending ?? 0;
  const needsAttentionCount =
    (outboxCounts.data?.failed ?? 0) + (outboxCounts.data?.needsReview ?? 0);
  const connected = isConnected(syncStatus);
  const savedDataDelivery =
    needsAttentionCount > 0
      ? "needsAttention"
      : !connected && pendingCount > 0
        ? "offlinePending"
        : "healthy";
  const logoutRisk = describeLogoutRisk({
    pending: pendingCount,
    failed: needsAttentionCount,
  });

  const performLogout = async (discardLocalData: boolean) => {
    setConfirmLogout(false);
    try {
      await logout();
      if (discardLocalData) wipeAllLocalData(getDb());
      clearActiveWorkspace();
    } catch (cause) {
      Alert.alert(
        "Could not log out",
        isAppError(cause)
          ? userMessage(cause)
          : "The secure session could not be removed. Please try again.",
      );
    }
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
        {
          label: "Save this workspace now",
          onPress: syncNow,
          variant: "primary",
        },
        {
          label: "Log out and keep all changes on this device",
          onPress: () => performLogout(false),
          variant: "secondary",
        },
        {
          label: "Discard all downloaded data and log out",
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
      <Screen scroll>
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
          {offline ? <Status kind="offline" label="Offline" /> : null}
        </View>

        <Section title="Workspace">
          <ListRow
            onPress={() => router.push("/account/workspace")}
            right={<Icon name="chevron-forward" size="sm" />}
            subtitle="Switch the active workspace"
            title={workspace?.name ?? "No workspace selected"}
          />
          <ListRow
            separator
            subtitle={activeMembership?.role.name ?? "Reconnect to check"}
            title="Role"
          />
          <ListRow
            separator
            subtitle={activeEvent?.name ?? "None selected"}
            title="Selected event"
          />
          <ListRow
            subtitle={
              syncStatus.lastSyncAt
                ? formatRelativeTime(syncStatus.lastSyncAt, Date.now())
                : "Never"
            }
            title="Last saved online"
          />
        </Section>

        <Section title="Preferences">
          <ListRow
            left={<Icon name="contrast-outline" />}
            onPress={() => router.push("/account/appearance")}
            right={<Icon name="chevron-forward" size="sm" />}
            separator
            title="Appearance"
          />
          <ListRow
            left={<Icon name="sync-outline" />}
            onPress={() => router.push("/account/sync")}
            right={
              savedDataDelivery === "healthy" ? (
                <Icon name="chevron-forward" size="sm" />
              ) : (
                <DeliveryStatus state={savedDataDelivery} />
              )
            }
            subtitle={savedDataSummary({
              pending: pendingCount,
              needsAttention: needsAttentionCount,
              connected,
            })}
            title="Saved data"
          />
        </Section>

        <Section title="Security">
          <ListRow
            disabled={!user || resetRequested}
            left={<Icon name="key-outline" />}
            onPress={() => void requestPasswordReset()}
            subtitle={
              resetRequested
                ? "Check your email for a password reset link"
                : (resetError ?? "Send a password reset link to your email")
            }
            title="Reset password"
          />
        </Section>

        <Section>
          <ListRow
            destructive
            left={
              <Icon color={theme.colors.destructive} name="log-out-outline" />
            }
            onPress={() => setConfirmLogout(true)}
            title="Log out"
          />
          {__DEV__ ? (
            <>
              <ListRow
                left={<Icon name="color-palette-outline" />}
                onPress={() => router.push("/account/gallery")}
                separator
                title="Component gallery (dev)"
              />
              <ListRow
                left={<Icon name="flask-outline" />}
                onPress={seedPerformanceDataset}
                subtitle="Adds 5,000 synthetic attendees to the active event"
                title="Seed performance dataset (dev)"
              />
            </>
          ) : null}
        </Section>

        <Text
          style={{
            color: theme.colors.mutedText,
            fontSize: theme.fontSize.small,
            textAlign: "center",
          }}
        >
          Runsheet {appVersion}
        </Text>
      </Screen>

      <Dialog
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
