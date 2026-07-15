import { useLocalSearchParams, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { OFFLINE_SAVE_NOTE } from "@/copy/sync-copy";
import { getDb } from "@/db/client";
import {
  AttendeeForm,
  type AttendeeFormHandle,
} from "@/features/attendees/components/attendee-form";
import { PermissionLostScreen } from "@/features/attendees/components/permission-lost-screen";
import { useAttendeeDetail } from "@/features/attendees/hooks/use-attendee-detail";
import { useEventGuestlists } from "@/features/attendees/hooks/use-event-guestlists";
import {
  isEmptyPatch,
  toUpdatePatch,
} from "@/features/attendees/lib/attendee-form-model";
import { canOpenAttendeeRoute } from "@/features/attendees/lib/route-permissions";
import { updateAttendeeLocal } from "@/features/attendees/repositories/attendee-write-repository";
import { useActiveEvent } from "@/features/events/hooks/use-active-event";
import { useEventPermissions } from "@/features/events/hooks/use-event-permissions";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import { newLocalId } from "@/lib/ids";
import { useUnsavedNavigation } from "@/lib/use-unsaved-navigation";
import { useSyncStatus } from "@/sync/sync-status-store";
import { useAfterOutboxChange } from "@/sync/use-after-outbox-change";
import { ActionBar } from "@/ui/action-bar";
import { Button } from "@/ui/button";
import { Dialog } from "@/ui/dialog";
import { CONTENT_MAX_WIDTH } from "@/ui/layout/layout-class";
import { Screen } from "@/ui/screen";
import { ScreenHeader } from "@/ui/screen-header";
import { AppText } from "@/ui/text";

// Expo Router requires default exports for route files.
export default function EditAttendeeScreen() {
  const router = useRouter();
  const { attendeeId } = useLocalSearchParams<{ attendeeId: string }>();
  const { state } = useAuth();
  const { workspace } = useActiveWorkspace();
  const { activeEvent } = useActiveEvent();
  const accountId = state.phase === "authenticated" ? state.user?.id : null;
  const activeScope =
    accountId && workspace && activeEvent
      ? {
          accountId,
          workspaceId: workspace.id,
          eventId: activeEvent.id,
        }
      : null;
  const { detail, dates } = useAttendeeDetail(attendeeId ?? "", activeScope);
  const { afterOutboxChange, isCurrentScope } =
    useAfterOutboxChange(activeScope);
  const guestlists = useEventGuestlists(detail?.eventId ?? null);
  const permissions = useEventPermissions(detail?.eventId ?? null);
  const [dirty, setDirty] = useState(false);
  const navigationGuard = useUnsavedNavigation(dirty);
  const formRef = useRef<AttendeeFormHandle>(null);
  const { deviceOnline } = useSyncStatus();

  const canEdit = canOpenAttendeeRoute(permissions, "edit");

  if (detail === undefined) return <Screen>{null}</Screen>;
  if (detail === null || !canEdit) {
    return (
      <PermissionLostScreen
        message={
          detail
            ? "You no longer have permission to edit attendees."
            : "That attendee is no longer available."
        }
        onBeforeLeave={navigationGuard.allowNext}
        title="Edit attendee"
      />
    );
  }
  if (!workspace || !accountId) {
    return (
      <Screen edges={["top", "left", "right"]}>
        <ScreenHeader
          leading={{ label: "Cancel", onPress: () => router.back() }}
          title="Edit attendee"
        />
        <View style={styles.empty}>
          <AppText color="secondaryText">
            This attendee is no longer available.
          </AppText>
        </View>
      </Screen>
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
      <Screen
        edges={["top", "left", "right"]}
        footer={
          <ActionBar
            maxContentWidth={CONTENT_MAX_WIDTH.form}
            {...(deviceOnline ? {} : { note: OFFLINE_SAVE_NOTE })}
          >
            <Button
              label="Save changes"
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
          title="Edit attendee"
        />
        <AttendeeForm
          dates={dates}
          displayId={detail.displayId}
          guestlists={guestlists}
          initialValues={currentValues}
          onSubmit={(values) => {
            if (!isCurrentScope) return;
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
              afterOutboxChange();
            }
            navigationGuard.allowNext();
            router.back();
          }}
          onDirtyChange={setDirty}
          ref={formRef}
          timezone={activeEvent?.timezone ?? "UTC"}
        />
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
        message="Your attendee edits have not been saved."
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
