import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { getDb } from "@/db/client";
import { emitInvalidation } from "@/db/invalidation";
import { AttendeeForm } from "@/features/attendees/components/attendee-form";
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
import { refreshOutboxCounts } from "@/sync/push-runner";
import { runSync } from "@/sync/sync-coordinator";
import { useTheme } from "@/theme/theme-provider";
import { RunsheetDialog } from "@/ui/runsheet-dialog";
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
  const permissions = useEventPermissions(detail?.eventId ?? null);
  const [dirty, setDirty] = useState(false);
  const navigationGuard = useUnsavedNavigation(dirty);

  const accountId = state.phase === "authenticated" ? state.user?.id : null;
  const canEdit = canOpenAttendeeRoute(permissions, "edit");

  useEffect(() => {
    if (detail === undefined) return;
    if (detail && canEdit) return;
    router.replace({
      pathname: "/attendees",
      params: {
        notice: detail
          ? "You no longer have permission to edit attendees."
          : "That attendee is no longer available.",
      },
    });
  }, [detail, canEdit, router]);

  if (detail === undefined) return <RunsheetScreen>{null}</RunsheetScreen>;
  if (detail === null || !canEdit) return null;
  if (!workspace || !accountId) {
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
            navigationGuard.allowNext();
            router.back();
          }}
          onDirtyChange={setDirty}
          submitLabel="Save changes"
          timezone={activeEvent?.timezone ?? "UTC"}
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
