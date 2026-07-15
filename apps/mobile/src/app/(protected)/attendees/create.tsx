import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { OFFLINE_SAVE_NOTE } from "@/copy/sync-copy";
import { getDb } from "@/db/client";
import { emitInvalidation } from "@/db/invalidation";
import {
  AttendeeForm,
  type AttendeeFormHandle,
} from "@/features/attendees/components/attendee-form";
import { PermissionLostScreen } from "@/features/attendees/components/permission-lost-screen";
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
import { useSyncStatus } from "@/sync/sync-status-store";
import { ActionBar } from "@/ui/action-bar";
import { Button } from "@/ui/button";
import { Dialog } from "@/ui/dialog";
import { CONTENT_MAX_WIDTH } from "@/ui/layout/layout-class";
import { Screen } from "@/ui/screen";
import { ScreenHeader } from "@/ui/screen-header";
import { AppText } from "@/ui/text";

// Expo Router requires default exports for route files.
export default function CreateAttendeeScreen() {
  const router = useRouter();
  const { state } = useAuth();
  const { workspace } = useActiveWorkspace();
  const { activeEvent } = useActiveEvent();
  const guestlists = useEventGuestlists(activeEvent?.id ?? null);
  const dates = useEventDates(activeEvent?.id ?? null);
  const [dirty, setDirty] = useState(false);
  const navigationGuard = useUnsavedNavigation(dirty);
  const formRef = useRef<AttendeeFormHandle>(null);
  const { deviceOnline } = useSyncStatus();

  const accountId = state.phase === "authenticated" ? state.user?.id : null;
  const canCreate = activeEvent
    ? canOpenAttendeeRoute(activeEvent.permissions, "create")
    : false;

  if (activeEvent && !canCreate) {
    return (
      <PermissionLostScreen
        message="You no longer have permission to add attendees."
        onBeforeLeave={navigationGuard.allowNext}
        title="New attendee"
      />
    );
  }

  if (!activeEvent || !workspace || !accountId) {
    return (
      <Screen edges={["top", "left", "right"]}>
        <ScreenHeader
          leading={{ label: "Cancel", onPress: () => router.back() }}
          title="Add attendee"
        />
        <View style={styles.empty}>
          <AppText color="secondaryText">
            Choose an event before adding attendees.
          </AppText>
        </View>
      </Screen>
    );
  }

  const eventId = activeEvent.id;

  return (
    <>
      <Screen
        edges={["top", "left", "right"]}
        footer={
          <ActionBar
            maxContentWidth={CONTENT_MAX_WIDTH.form}
            {...(deviceOnline ? {} : { note: OFFLINE_SAVE_NOTE })}
          >
            <Button
              label="Add attendee"
              onPress={() => formRef.current?.submit()}
            />
          </ActionBar>
        }
        form
        maxContentWidth={CONTENT_MAX_WIDTH.form}
        scroll
      >
        <ScreenHeader
          leading={{ label: "Cancel", onPress: () => router.back() }}
          title="Add attendee"
        />
        <AttendeeForm
          dates={dates}
          guestlists={guestlists}
          // Guestlists/dates load async via useLocalQuery; re-init the form
          // once they arrive so the single-option defaults actually apply
          // (the form captures initialValues once on mount).
          key={`${eventId}:${guestlists.length}:${dates.length}`}
          initialValues={{
            name: "",
            email: "",
            guestlistId:
              guestlists.length === 1 ? (guestlists[0]?.id ?? null) : null,
            eventDateIds:
              dates.length === 1 ? dates.map((date) => date.id) : [],
            customFieldValues: {},
          }}
          onDirtyChange={setDirty}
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
          ref={formRef}
          timezone={activeEvent.timezone}
        />
        <AppText color="secondaryText" style={styles.helper} variant="caption">
          The attendee will be added to the selected event and can be checked
          in once approved.
        </AppText>
      </Screen>
      <Dialog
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
  helper: { marginTop: 8 },
});
