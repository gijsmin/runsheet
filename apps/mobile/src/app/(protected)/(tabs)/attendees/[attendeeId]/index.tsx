import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { AttendeeSyncIssuesCard } from "@/features/attendees/components/attendee-sync-issues";
import { CheckInPanel } from "@/features/attendees/components/check-in-panel";
import { CustomFieldValuesSection } from "@/features/attendees/components/custom-field-values-section";
import { useAttendeeDetail } from "@/features/attendees/hooks/use-attendee-detail";
import { rowSyncBadge } from "@/features/attendees/lib/attendee-presentation";
import { useActiveEvent } from "@/features/events/hooks/use-active-event";
import { useEventPermissions } from "@/features/events/hooks/use-event-permissions";
import { userMessage } from "@/lib/app-error";
import { useTheme } from "@/theme/theme-provider";
import { RunsheetIconButton } from "@/ui/runsheet-icon-button";
import { RunsheetListRow } from "@/ui/runsheet-list-row";
import { RunsheetScreen } from "@/ui/runsheet-screen";
import { RunsheetSection } from "@/ui/runsheet-section";
import { RunsheetStatus } from "@/ui/runsheet-status";

// Expo Router requires default exports for route files.
export default function AttendeeDetailScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const { attendeeId } = useLocalSearchParams<{ attendeeId: string }>();
  const { detail, dates, error } = useAttendeeDetail(attendeeId ?? "");
  const { events } = useActiveEvent();
  const permissions = useEventPermissions(detail?.eventId ?? null);
  const canEdit = permissions.includes("attendee.update");

  if (error) {
    return (
      <RunsheetScreen>
        <Text style={{ color: theme.colors.destructive }}>
          {userMessage(error)}
        </Text>
      </RunsheetScreen>
    );
  }

  if (detail === undefined) return <RunsheetScreen>{null}</RunsheetScreen>;

  if (detail === null) {
    return (
      <RunsheetScreen>
        <Stack.Screen options={{ title: "Attendee" }} />
        <View style={styles.missing}>
          <Text
            style={{
              color: theme.colors.text,
              fontSize: theme.fontSize.body,
              fontWeight: "600",
            }}
          >
            Attendee not found
          </Text>
          <Text style={{ color: theme.colors.secondaryText, marginTop: 4 }}>
            It may have been removed from this event.
          </Text>
        </View>
      </RunsheetScreen>
    );
  }

  const badge = rowSyncBadge(detail.syncStatus, detail.deletedRemotely);
  const timezone =
    events.find((event) => event.id === detail.eventId)?.timezone ?? "UTC";

  return (
    <>
      <Stack.Screen
        options={{
          title: detail.name,
          ...(canEdit
            ? {
                headerRight: () => (
                  <RunsheetIconButton
                    accessibilityLabel="Edit attendee"
                    icon="create-outline"
                    onPress={() =>
                      router.push(`/attendees/${detail.localId}/edit`)
                    }
                  />
                ),
              }
            : {}),
        }}
      />
      <RunsheetScreen scroll>
        <View style={styles.header}>
          <Text
            accessibilityRole="header"
            style={{
              color: theme.colors.text,
              fontSize: theme.fontSize.title,
              fontWeight: "700",
            }}
          >
            {detail.name}
          </Text>
          <Text style={{ color: theme.colors.secondaryText, marginTop: 2 }}>
            {[detail.displayId ?? "syncing…", detail.guestlist.name]
              .filter(Boolean)
              .join(" · ")}
          </Text>
          <View style={styles.headerStatus}>
            <RunsheetStatus
              kind={
                detail.status === "APPROVED"
                  ? "success"
                  : detail.status === "DECLINED"
                    ? "destructive"
                    : "neutral"
              }
              label={detail.status.toLowerCase()}
            />
            {badge ? (
              <RunsheetStatus
                kind={badge === "failed" ? "destructive" : badge}
                label={
                  badge === "pending"
                    ? "Pending sync"
                    : badge === "failed"
                      ? "Sync failed"
                      : "Needs review"
                }
              />
            ) : null}
          </View>
        </View>

        <AttendeeSyncIssuesCard
          eventId={detail.eventId}
          localId={detail.localId}
          onChanged={() => {}}
        />

        <CheckInPanel dates={dates} detail={detail} timezone={timezone} />

        <RunsheetSection title="Contact">
          <RunsheetListRow
            subtitle={detail.email ?? "No email"}
            title="Email"
          />
        </RunsheetSection>

        <CustomFieldValuesSection
          customFields={detail.guestlist.customFields}
          values={detail.customFieldValues}
        />

        {detail.assignedItems.length > 0 ? (
          <RunsheetSection title="Items">
            {detail.assignedItems.map((item, index) => (
              <RunsheetListRow
                key={item.id}
                separator={index < detail.assignedItems.length - 1}
                subtitle={`${item.status.toLowerCase()}${item.issuedAt ? " · issued" : ""}`}
                title={item.itemName}
              />
            ))}
          </RunsheetSection>
        ) : null}
      </RunsheetScreen>
    </>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: 20, marginTop: 8 },
  headerStatus: { flexDirection: "row", gap: 16, marginTop: 8 },
  missing: { alignItems: "center", paddingTop: 80 },
});
