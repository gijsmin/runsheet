import { Stack, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { getDb } from "@/db/client";
import { emitInvalidation } from "@/db/invalidation";
import { AttendeeForm } from "@/features/attendees/components/attendee-form";
import {
  useEventDates,
  useEventGuestlists,
} from "@/features/attendees/hooks/use-event-guestlists";
import { toCreatePayload } from "@/features/attendees/lib/attendee-form-model";
import { canOpenAttendeeRoute } from "@/features/attendees/lib/route-permissions";
import { createAttendeeLocal } from "@/features/attendees/repositories/attendee-write-repository";
import { useActiveEvent } from "@/features/events/hooks/use-active-event";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import { newLocalId } from "@/lib/ids";
import { useUnsavedNavigation } from "@/lib/use-unsaved-navigation";
import { refreshOutboxCounts } from "@/sync/push-runner";
import { runSync } from "@/sync/sync-coordinator";
import { useTheme } from "@/theme/theme-provider";
import { RunsheetDialog } from "@/ui/runsheet-dialog";
import { RunsheetScreen } from "@/ui/runsheet-screen";

// Expo Router requires default exports for route files.
export default function CreateAttendeeScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const { state } = useAuth();
  const { workspace } = useActiveWorkspace();
  const { activeEvent } = useActiveEvent();
  const guestlists = useEventGuestlists(activeEvent?.id ?? null);
  const dates = useEventDates(activeEvent?.id ?? null);
  const [dirty, setDirty] = useState(false);
  const navigationGuard = useUnsavedNavigation(dirty);

  const accountId = state.phase === "authenticated" ? state.user?.id : null;
  const canCreate = activeEvent
    ? canOpenAttendeeRoute(activeEvent.permissions, "create")
    : false;

  useEffect(() => {
    if (!activeEvent || canCreate) return;
    router.replace({
      pathname: "/attendees",
      params: { notice: "You no longer have permission to add attendees." },
    });
  }, [activeEvent, canCreate, router]);

  if (activeEvent && !canCreate) return null;

  if (!activeEvent || !workspace || !accountId) {
    return (
      <RunsheetScreen>
        <Stack.Screen options={{ title: "New attendee" }} />
        <View style={styles.empty}>
          <Text style={{ color: theme.colors.secondaryText }}>
            Choose an event before adding attendees.
          </Text>
        </View>
      </RunsheetScreen>
    );
  }

  const eventId = activeEvent.id;

  return (
    <>
      <Stack.Screen options={{ title: "New attendee" }} />
      <RunsheetScreen form scroll>
        <AttendeeForm
          dates={dates}
          guestlists={guestlists}
          initialValues={{
            name: "",
            email: "",
            guestlistId:
              guestlists.length === 1 ? (guestlists[0]?.id ?? null) : null,
            eventDateIds:
              dates.length === 1 ? dates.map((date) => date.id) : [],
            customFieldValues: {},
          }}
          onSubmit={(values) => {
            const localId = newLocalId();
            createAttendeeLocal(getDb(), {
              localId,
              idempotencyKey: newLocalId(),
              accountId,
              workspaceId: workspace.id,
              eventId,
              input: toCreatePayload(values),
            });
            refreshOutboxCounts(getDb());
            emitInvalidation(`attendees:${eventId}`, "outbox");
            void runSync(
              {
                accountId,
                workspaceId: workspace.id,
                workspaceSlug: workspace.slug,
                eventId,
              },
              "outbox-append",
            );
            navigationGuard.allowNext();
            router.replace(`/attendees/${localId}`);
          }}
          onDirtyChange={setDirty}
          submitLabel="Add attendee"
          timezone={activeEvent.timezone}
        />
      </RunsheetScreen>
      <RunsheetDialog
        actions={[
          {
            label: "Discard changes",
            onPress: navigationGuard.discard,
            variant: "destructive",
          },
          {
            label: "Keep editing",
            onPress: navigationGuard.stay,
            variant: "secondary",
          },
        ]}
        message="Your attendee has not been saved."
        onDismiss={navigationGuard.stay}
        title="Discard unsaved changes?"
        visible={navigationGuard.visible}
      />
    </>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: "center", paddingTop: 60 },
});
