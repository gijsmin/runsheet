import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { getDb } from "@/db/client";
import { emitInvalidation } from "@/db/invalidation";
import { AttendeeForm } from "@/features/attendees/components/attendee-form";
import { useAttendeeDetail } from "@/features/attendees/hooks/use-attendee-detail";
import { useEventGuestlists } from "@/features/attendees/hooks/use-event-guestlists";
import {
  isEmptyPatch,
  toUpdatePatch,
} from "@/features/attendees/lib/attendee-form-model";
import { updateAttendeeLocal } from "@/features/attendees/repositories/attendee-write-repository";
import { useActiveEvent } from "@/features/events/hooks/use-active-event";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import { useAuth } from "@/auth/auth-provider";
import { newLocalId } from "@/lib/ids";
import { refreshOutboxCounts } from "@/sync/push-runner";
import { runSync } from "@/sync/sync-coordinator";
import { useTheme } from "@/theme/theme-provider";
import { RunsheetScreen } from "@/ui/runsheet-screen";

// Expo Router requires default exports for route files.
export default function EditAttendeeScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const { attendeeId } = useLocalSearchParams<{ attendeeId: string }>();
  const { state } = useAuth();
  const { workspace } = useActiveWorkspace();
  const { activeEvent } = useActiveEvent();
  const { detail, dates } = useAttendeeDetail(attendeeId ?? "");
  const guestlists = useEventGuestlists(detail?.eventId ?? null);

  const accountId = state.phase === "authenticated" ? state.user?.id : null;

  if (detail === undefined) return <RunsheetScreen>{null}</RunsheetScreen>;
  if (detail === null || !workspace || !accountId) {
    return (
      <RunsheetScreen>
        <Stack.Screen options={{ title: "Edit attendee" }} />
        <View style={styles.empty}>
          <Text style={{ color: theme.colors.secondaryText }}>
            This attendee is no longer available.
          </Text>
        </View>
      </RunsheetScreen>
    );
  }

  const currentValues = {
    name: detail.name,
    email: detail.email ?? "",
    guestlistId: detail.guestlist.id,
    eventDateIds: detail.eventDateIds,
    customFieldValues: Object.fromEntries(
      [...detail.customFieldValues.entries()].map(([id, value]) => [
        id,
        value ?? undefined,
      ]),
    ),
  };

  return (
    <>
      <Stack.Screen options={{ title: `Edit ${detail.name}` }} />
      <RunsheetScreen form scroll>
        <AttendeeForm
          dates={dates}
          guestlists={guestlists}
          initialValues={currentValues}
          onSubmit={(values) => {
            const patch = toUpdatePatch(values, {
              name: detail.name,
              email: detail.email,
              guestlistId: detail.guestlist.id,
              eventDateIds: detail.eventDateIds,
              customFieldValues: detail.customFieldValues,
            });
            if (!isEmptyPatch(patch)) {
              updateAttendeeLocal(getDb(), {
                localId: detail.localId,
                patch,
                newIdempotencyKey: newLocalId(),
              });
              refreshOutboxCounts(getDb());
              emitInvalidation(`attendees:${detail.eventId}`, "outbox");
              void runSync(
                {
                  accountId,
                  workspaceId: workspace.id,
                  workspaceSlug: workspace.slug,
                  eventId: detail.eventId,
                },
                "outbox-append",
              );
            }
            router.back();
          }}
          submitLabel="Save changes"
          timezone={activeEvent?.timezone ?? "UTC"}
        />
      </RunsheetScreen>
    </>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: "center", paddingTop: 60 },
});
