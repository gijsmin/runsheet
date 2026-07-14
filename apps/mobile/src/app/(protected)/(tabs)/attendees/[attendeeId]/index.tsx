import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { AttendeeSyncIssuesCard } from "@/features/attendees/components/attendee-sync-issues";
import { CheckInPanel } from "@/features/attendees/components/check-in-panel";
import { CustomFieldValuesSection } from "@/features/attendees/components/custom-field-values-section";
import { useAttendeeDetail } from "@/features/attendees/hooks/use-attendee-detail";
import { rowSyncBadge } from "@/features/attendees/lib/attendee-presentation";
import { useActiveEvent } from "@/features/events/hooks/use-active-event";
import { useEventPermissions } from "@/features/events/hooks/use-event-permissions";
import { userMessage } from "@/lib/app-error";
import { useTheme } from "@/theme/theme-provider";
import { IconButton } from "@/ui/icon-button";
import { ListRow } from "@/ui/list-row";
import { motion } from "@/ui/motion";
import { Screen } from "@/ui/screen";
import { Section } from "@/ui/section";
import { Status } from "@/ui/status";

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
      <Screen>
        <Animated.View entering={motion.fadeIn} style={styles.state}>
          <Text style={{ color: theme.colors.destructive }}>
            {userMessage(error)}
          </Text>
        </Animated.View>
      </Screen>
    );
  }

  if (detail === undefined) {
    return (
      <Screen>
        <Animated.View
          accessibilityLabel="Loading attendee"
          accessibilityRole="progressbar"
          entering={motion.fadeIn}
          style={styles.state}
        >
          <ActivityIndicator color={theme.colors.accentText} />
        </Animated.View>
      </Screen>
    );
  }

  if (detail === null) {
    return (
      <Screen>
        <Stack.Screen options={{ title: "Attendee" }} />
        <Animated.View entering={motion.fadeIn} style={styles.missing}>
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
        </Animated.View>
      </Screen>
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
                  <IconButton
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
      <Screen scroll>
        <Animated.View entering={motion.riseIn} style={styles.header}>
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
            <Status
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
              <Status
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
        </Animated.View>

        <AttendeeSyncIssuesCard
          eventId={detail.eventId}
          localId={detail.localId}
          onChanged={() => {}}
        />

        <CheckInPanel dates={dates} detail={detail} timezone={timezone} />

        <Section title="Contact">
          <ListRow subtitle={detail.email ?? "No email"} title="Email" />
        </Section>

        <CustomFieldValuesSection
          customFields={detail.guestlist.customFields}
          values={detail.customFieldValues}
        />

        {detail.assignedItems.length > 0 ? (
          <Section title="Items">
            {detail.assignedItems.map((item, index) => (
              <ListRow
                key={item.id}
                separator={index < detail.assignedItems.length - 1}
                subtitle={`${item.status.toLowerCase()}${item.issuedAt ? " · issued" : ""}`}
                title={item.itemName}
              />
            ))}
          </Section>
        ) : null}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: 20, marginTop: 8 },
  headerStatus: { flexDirection: "row", gap: 16, marginTop: 8 },
  missing: { alignItems: "center", paddingTop: 80 },
  state: { alignItems: "center", paddingTop: 80 },
});
