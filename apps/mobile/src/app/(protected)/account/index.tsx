import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { useMutation } from "urql";
import { useAuth } from "@/auth/auth-provider";
import { savedDataShortStatus } from "@/copy/sync-copy";
import { getDb } from "@/db/client";
import { wipeAllLocalData } from "@/db/maintenance";
import { useLocalQuery } from "@/db/use-local-query";
import { seedLocalAttendees } from "@/dev/seed-local-attendees";
import { SavedDataSheet } from "@/features/account/components/saved-data-sheet";
import { describeLogoutRisk } from "@/features/account/lib/logout-guard";
import { useEventGuestlists } from "@/features/attendees/hooks/use-event-guestlists";
import { RequestPasswordReset } from "@/features/auth/graphql/operations";
import { EventPickerSheet } from "@/features/events/components/event-picker-sheet";
import { useActiveEvent } from "@/features/events/hooks/use-active-event";
import { WorkspaceList } from "@/features/workspaces/components/workspace-list";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import type { ThemePreference } from "@/theme/theme-preference";
import { fromCombinedError, isAppError, userMessage } from "@/lib/app-error";
import { clearBackoffs, countOutbox } from "@/sync/outbox-repository";
import { runSync } from "@/sync/sync-coordinator";
import { isConnected, useSyncStatus } from "@/sync/sync-status-store";
import { useTheme } from "@/theme/theme-provider";
import { Dialog } from "@/ui/dialog";
import { Icon } from "@/ui/icon";
import { ListRow } from "@/ui/list-row";
import { CONTENT_MAX_WIDTH } from "@/ui/layout/layout-class";
import { Screen } from "@/ui/screen";
import { ScreenHeader } from "@/ui/screen-header";
import { Section } from "@/ui/section";
import { SegmentedControl } from "@/ui/segmented-control";
import { RunsheetSheet } from "@/ui/sheet";
import { Status } from "@/ui/status";
import { AppText } from "@/ui/text";

const THEME_OPTIONS: readonly { value: ThemePreference; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

type AccountSheet = "workspace" | "event" | "theme" | "savedData" | null;

// Expo Router requires default exports for route files.
export default function AccountScreen() {
  const { theme, preference, setPreference } = useTheme();
  const router = useRouter();
  const { state, logout } = useAuth();
  const { workspace, clearActiveWorkspace } = useActiveWorkspace();
  const { activeEvent } = useActiveEvent();
  const syncStatus = useSyncStatus();
  const [openSheet, setOpenSheet] = useState<AccountSheet>(null);
  const closeSheet = () => setOpenSheet(null);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [resetRequested, setResetRequested] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [, requestReset] = useMutation(RequestPasswordReset);

  const user = state.phase === "authenticated" ? state.user : null;
  const offline =
    state.phase === "authenticated" && state.connectivity === "offlineLocal";
  const appVersion = Constants.expoConfig?.version ?? "dev";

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

  const appearanceValue =
    preference === "system"
      ? "System"
      : preference === "dark"
        ? "Dark"
        : "Light";
  const buildNumber = Constants.expoConfig?.ios?.buildNumber ?? null;

  return (
    <>
      <Screen
        edges={["top", "left", "right"]}
        maxContentWidth={CONTENT_MAX_WIDTH.form}
        padded={false}
        scroll
      >
        <View style={styles.headerPad}>
          <ScreenHeader
            leading={{
              backIcon: true,
              label: "Attendees",
              onPress: () => router.back(),
            }}
            title="Account"
          />
        </View>
        <View style={styles.sections}>
          <Section>
            <View style={styles.identity}>
              <AppText accessibilityRole="header" variant="bodyEmphasis">
                {user
                  ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() ||
                    user.email
                  : "Offline"}
              </AppText>
              {user ? (
                <AppText color="secondaryText" variant="listSecondary">
                  {user.email}
                </AppText>
              ) : null}
              {offline ? <Status kind="offline" label="Offline" /> : null}
            </View>
          </Section>

          <Section title="Workspace">
            <ListRow
              onPress={() => setOpenSheet("workspace")}
              plainTitle
              right={
                <View style={styles.value}>
                  <AppText color="secondaryText" variant="body">
                    {workspace?.name ?? "None selected"}
                  </AppText>
                  <Icon
                    color={theme.colors.mutedText}
                    name="chevron-forward"
                    size="sm"
                  />
                </View>
              }
              separator
              title="Workspace"
            />
            <ListRow
              onPress={() => setOpenSheet("event")}
              plainTitle
              right={
                <View style={styles.value}>
                  <AppText
                    color="secondaryText"
                    numberOfLines={1}
                    style={styles.valueText}
                    variant="body"
                  >
                    {activeEvent?.name ?? "None selected"}
                  </AppText>
                  <Icon
                    color={theme.colors.mutedText}
                    name="chevron-forward"
                    size="sm"
                  />
                </View>
              }
              title="Event"
            />
          </Section>

          <Section title="Appearance">
            <ListRow
              onPress={() => setOpenSheet("theme")}
              plainTitle
              right={
                <View style={styles.value}>
                  <AppText color="secondaryText" variant="body">
                    {appearanceValue}
                  </AppText>
                  <Icon
                    color={theme.colors.mutedText}
                    name="chevron-forward"
                    size="sm"
                  />
                </View>
              }
              title="Theme"
            />
          </Section>

          <Section title="Saved data">
            <ListRow
              onPress={() => setOpenSheet("savedData")}
              plainTitle
              right={
                <View style={styles.value}>
                  <AppText
                    style={{
                      color:
                        savedDataDelivery === "healthy"
                          ? theme.colors.secondaryText
                          : savedDataDelivery === "needsAttention"
                            ? theme.colors.destructive
                            : theme.colors.pendingSync,
                    }}
                    variant="body"
                  >
                    {savedDataShortStatus({
                      pending: pendingCount,
                      needsAttention: needsAttentionCount,
                      connected,
                    })}
                  </AppText>
                  <Icon
                    color={theme.colors.mutedText}
                    name="chevron-forward"
                    size="sm"
                  />
                </View>
              }
              title="Offline data"
            />
          </Section>

          <Section title="Security">
            <ListRow
              disabled={!user || resetRequested}
              onPress={() => void requestPasswordReset()}
              plainTitle
              right={
                <Icon
                  color={theme.colors.mutedText}
                  name="chevron-forward"
                  size="sm"
                />
              }
              title="Reset password"
              {...(resetRequested || resetError
                ? {
                    subtitle: resetRequested
                      ? "Check your email for a password reset link"
                      : (resetError ?? ""),
                  }
                : {})}
            />
          </Section>

          <Section>
            <ListRow
              destructive
              onPress={() => setConfirmLogout(true)}
              plainTitle
              title="Log out"
            />
            {__DEV__ ? (
              <>
                <ListRow
                  onPress={() => router.push("/account/gallery")}
                  plainTitle
                  separator
                  title="Component gallery (dev)"
                />
                <ListRow
                  onPress={seedPerformanceDataset}
                  plainTitle
                  subtitle="Adds 5,000 synthetic attendees to the active event"
                  title="Seed performance dataset (dev)"
                />
              </>
            ) : null}
          </Section>

          <AppText color="mutedText" style={styles.version} variant="caption">
            {`Runsheet ${appVersion}${buildNumber ? ` (${buildNumber})` : ""}`}
          </AppText>
        </View>
      </Screen>

      <RunsheetSheet
        onClose={closeSheet}
        title="Workspace"
        visible={openSheet === "workspace"}
      >
        <View style={styles.sheetBody}>
          <WorkspaceList onSelected={closeSheet} />
        </View>
      </RunsheetSheet>

      <EventPickerSheet onClose={closeSheet} visible={openSheet === "event"} />

      <RunsheetSheet
        onClose={closeSheet}
        title="Theme"
        visible={openSheet === "theme"}
      >
        <View style={styles.sheetBody}>
          <SegmentedControl
            accessibilityLabel="Theme"
            onChange={setPreference}
            options={THEME_OPTIONS}
            value={preference}
          />
          <AppText color="mutedText" style={styles.themeNote} variant="caption">
            System follows your device's appearance automatically.
          </AppText>
        </View>
      </RunsheetSheet>

      <SavedDataSheet
        onClose={closeSheet}
        visible={openSheet === "savedData"}
      />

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
  headerPad: { paddingHorizontal: 16 },
  identity: { gap: 2, paddingVertical: 12 },
  sections: { paddingHorizontal: 16, paddingTop: 8 },
  sheetBody: { paddingBottom: 24, paddingHorizontal: 16, paddingTop: 8 },
  themeNote: { marginTop: 10 },
  // Cap so the row label ("Selected event") always renders in full; the
  // event name is the part that may ellipsize, like the design.
  value: { alignItems: "center", flexDirection: "row", gap: 6, maxWidth: 210 },
  valueText: { flexShrink: 1 },
  version: { marginTop: 8, textAlign: "center" },
});
