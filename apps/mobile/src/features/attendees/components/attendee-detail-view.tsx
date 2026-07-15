import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { featureFlags } from "@/config/feature-flags";
import { useActiveEvent } from "@/features/events/hooks/use-active-event";
import { useEventPermissions } from "@/features/events/hooks/use-event-permissions";
import { AttendeeItemsSection } from "@/features/items/components/attendee-items-section";
import { usePendingUnitCount } from "@/features/items/hooks/use-attendee-items";
import { canReadItems } from "@/features/items/lib/item-permissions";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import { userMessage } from "@/lib/app-error";
import { isConnected, useSyncStatus } from "@/sync/sync-status-store";
import { useTheme } from "@/theme/theme-provider";
import { ActionBar } from "@/ui/action-bar";
import { Button } from "@/ui/button";
import { DeliveryStatus } from "@/ui/delivery-status";
import { Dialog } from "@/ui/dialog";
import { IconButton } from "@/ui/icon-button";
import { ListRow } from "@/ui/list-row";
import { Screen } from "@/ui/screen";
import { Section } from "@/ui/section";
import { Status } from "@/ui/status";
import { AppText } from "@/ui/text";
import { useAttendeeDetail } from "../hooks/use-attendee-detail";
import { useAttendeeStatusAction } from "../hooks/use-attendee-status-action";
import { useCheckInAction } from "../hooks/use-check-in-action";
import {
  attendeeDecisionModel,
  checkInActionBarModel,
  checkInPanelModel,
  deliveryState,
} from "../lib/attendee-presentation";
import { formatEventDate } from "../lib/format-event-date";
import { guestlistBarColor } from "../lib/guestlist-color";
import { AttendeeRemarksSection } from "./attendee-remarks-section";
import { AttendeeSyncIssuesCard } from "./attendee-sync-issues";
import { CheckInAnywaySheet } from "./check-in-anyway-sheet";
import { CheckInPanel } from "./check-in-panel";
import { CustomFieldValuesSection } from "./custom-field-values-section";
import { RelatedAttendeesSection } from "./related-attendees-section";

type AttendeeDetailViewProps = {
  localId: string;
  /** Rendered inside a split-view pane — skips the stack header. */
  embedded?: boolean;
};

/** The attendee detail body. Owned by the route shell and the tablet split pane. */
export const AttendeeDetailView = ({
  localId,
  embedded = false,
}: AttendeeDetailViewProps) => {
  const { theme } = useTheme();
  const router = useRouter();
  const { state } = useAuth();
  const { workspace } = useActiveWorkspace();
  const { events, activeEvent } = useActiveEvent();
  const accountId = state.phase === "authenticated" ? state.user?.id : null;
  const activeScope =
    accountId && workspace && activeEvent
      ? {
          accountId,
          workspaceId: workspace.id,
          eventId: activeEvent.id,
        }
      : null;
  const { detail, dates, error } = useAttendeeDetail(localId, activeScope);
  const connected = isConnected(useSyncStatus());
  const permissions = useEventPermissions(detail?.eventId ?? null);
  const checkInAction = useCheckInAction({
    localId,
    attendeeName: detail?.name ?? "",
    syncScope: detail
      ? {
          accountId: detail.accountId,
          workspaceId: detail.workspaceId,
          eventId: detail.eventId,
        }
      : null,
  });
  const statusAction = useAttendeeStatusAction({
    localId,
    attendeeName: detail?.name ?? "",
    syncScope: detail
      ? {
          accountId: detail.accountId,
          workspaceId: detail.workspaceId,
          eventId: detail.eventId,
        }
      : null,
  });
  const pendingItemCount = usePendingUnitCount(
    localId,
    detail
      ? {
          accountId: detail.accountId,
          workspaceId: detail.workspaceId,
          eventId: detail.eventId,
        }
      : null,
  );
  const [confirmDecline, setConfirmDecline] = useState(false);
  const [pickingOtherDate, setPickingOtherDate] = useState(false);

  if (error) {
    return (
      <Screen>
        <AppText color="destructive">{userMessage(error)}</AppText>
      </Screen>
    );
  }
  if (detail === undefined) return <Screen>{null}</Screen>;
  if (detail === null) {
    return (
      <Screen>
        {!embedded ? <Stack.Screen options={{ title: "Attendee" }} /> : null}
        <View style={styles.missing}>
          <AppText variant="bodyEmphasis">Attendee not found</AppText>
          <AppText color="secondaryText" style={styles.missingDetail}>
            It may have been removed from this event.
          </AppText>
        </View>
      </Screen>
    );
  }

  const canEdit = permissions.includes("attendee.update");
  const delivery = deliveryState({
    syncStatus: detail.syncStatus,
    deletedRemotely: detail.deletedRemotely,
    connected,
  });
  const timezone =
    events.find((event) => event.id === detail.eventId)?.timezone ?? "UTC";
  const markerColor = guestlistBarColor(
    detail.guestlist.id,
    detail.guestlist.color,
    theme.scheme,
    theme.colors.mutedText,
  );

  const checkedInDateIds = new Set(
    detail.activeCheckIns.map((checkIn) => checkIn.eventDateId),
  );
  const panel = checkInPanelModel({
    allDates: dates.map((date) => ({
      id: date.id,
      label: date.name ?? formatEventDate(date.startsAt, timezone),
    })),
    attendedIds: new Set(detail.eventDateIds),
    checkedInDateIds,
  });
  const action = checkInActionBarModel({
    status: detail.status,
    canPerform: permissions.includes("checkin.perform"),
    canUndo: permissions.includes("checkin.undo"),
    dates: panel.rows,
    checkedInDateIds,
  });
  const toDateId = (dateId: string) => (dateId === "" ? null : dateId);
  const canCheckInAnyway =
    permissions.includes("checkin.perform") &&
    detail.status === "APPROVED" &&
    panel.otherDates.length > 0;

  const canApprove = permissions.includes("attendee.approve");
  const canDecline = permissions.includes("attendee.decline");
  const showApproval =
    featureFlags.mobileAttendeeApproval &&
    detail.status === "PENDING" &&
    (canApprove || canDecline);
  const decision = attendeeDecisionModel({
    canApproveItems: permissions.includes("item.approve"),
    pendingItemCount,
  });
  const syncScope = {
    accountId: detail.accountId,
    workspaceId: detail.workspaceId,
    eventId: detail.eventId,
  };

  // Exactly one surface owns the check-in action. A multi-date attendee has no
  // sticky bar at all — its dates own their own rows — so the footer is free for
  // the approval decision, which is what actually unblocks check-in.
  const renderFooter = () => {
    if (showApproval) {
      return (
        <ActionBar note={decision.note}>
          {canApprove ? (
            <Button
              label="Approve"
              onPress={() =>
                statusAction("approve", { includeItems: decision.includeItems })
              }
            />
          ) : null}
          {canDecline ? (
            <Button
              label="Decline"
              onPress={() => setConfirmDecline(true)}
              variant="destructive"
            />
          ) : null}
        </ActionBar>
      );
    }
    if (action.kind !== "checkIn" && action.kind !== "undo") return null;
    return (
      <ActionBar>
        <Button
          label={action.label}
          onPress={() =>
            action.kind === "undo"
              ? checkInAction.undo(toDateId(action.dateId))
              : checkInAction.checkIn(toDateId(action.dateId))
          }
          variant={action.kind === "undo" ? "secondary" : "primary"}
        />
      </ActionBar>
    );
  };

  return (
    <>
      {!embedded ? (
        <Stack.Screen
          options={{
            title: detail.displayId ?? "Attendee",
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
      ) : null}
      <Screen footer={renderFooter()} scroll>
        <View style={styles.header}>
          <AppText accessibilityRole="header" variant="screenTitle">
            {detail.name}
          </AppText>
          <View style={styles.identityMeta}>
            <View style={[styles.dot, { backgroundColor: markerColor }]} />
            <AppText color="secondaryText" variant="secondaryBody">
              {[detail.displayId ?? "Saving…", detail.guestlist.name]
                .filter(Boolean)
                .join(" · ")}
            </AppText>
          </View>
          <View style={styles.headerStatus}>
            <Status
              kind={
                detail.status === "APPROVED"
                  ? "success"
                  : detail.status === "DECLINED"
                    ? "destructive"
                    : "neutral"
              }
              label={
                detail.status === "PENDING"
                  ? "Awaiting approval"
                  : detail.status === "DECLINED"
                    ? "Declined"
                    : "Approved"
              }
            />
            <DeliveryStatus showLabel state={delivery} />
          </View>
        </View>

        <AttendeeSyncIssuesCard
          localId={detail.localId}
          onChanged={() => {}}
          syncScope={syncScope}
        />

        <CheckInPanel
          activeCheckIns={detail.activeCheckIns}
          canPerform={permissions.includes("checkin.perform")}
          canUndo={permissions.includes("checkin.undo")}
          mode={
            action.kind === "rows"
              ? "rows"
              : action.kind === "none"
                ? "blocked"
                : "sticky"
          }
          onCheckIn={checkInAction.checkIn}
          onUndo={checkInAction.undo}
          rows={panel.rows}
          timezone={timezone}
          {...(action.kind === "none" && !showApproval
            ? { blockedReason: action.reason }
            : {})}
          {...(canCheckInAnyway
            ? { onOtherDates: () => setPickingOtherDate(true) }
            : {})}
        />

        {featureFlags.mobileItemManagement && canReadItems(permissions) ? (
          <AttendeeItemsSection
            attendeeEventDateIds={detail.eventDateIds}
            attendeeLocalId={detail.localId}
            attendeeStatus={detail.status}
            dates={dates}
            guestlistId={detail.guestlist.id}
            permissions={permissions}
            syncScope={syncScope}
            timezone={timezone}
          />
        ) : null}

        {permissions.includes("attendee.remarks.view") ? (
          <AttendeeRemarksSection
            attendeeLocalId={detail.localId}
            permissions={permissions}
            syncScope={syncScope}
            timezone={timezone}
          />
        ) : null}

        <RelatedAttendeesSection
          attendeeLocalId={detail.localId}
          dates={dates}
          syncScope={syncScope}
          timezone={timezone}
        />

        <CustomFieldValuesSection
          customFields={detail.guestlist.customFields}
          values={detail.customFieldValues}
        />

        <Section title="Contact">
          <ListRow
            subtitle={detail.email ?? "No email"}
            title="Email"
            {...(detail.email
              ? {
                  onPress: () => {
                    void Linking.openURL(`mailto:${detail.email}`);
                  },
                }
              : {})}
          />
        </Section>
      </Screen>

      <CheckInAnywaySheet
        attendeeName={detail.name}
        dates={panel.otherDates}
        onClose={() => setPickingOtherDate(false)}
        onConfirm={(eventDateId) => {
          setPickingOtherDate(false);
          checkInAction.checkIn(eventDateId);
        }}
        visible={pickingOtherDate}
      />

      <Dialog
        actions={[
          {
            label: "Decline attendee",
            onPress: () => {
              setConfirmDecline(false);
              statusAction("decline", { includeItems: decision.includeItems });
            },
            variant: "destructive",
          },
          {
            label: "Cancel",
            onPress: () => setConfirmDecline(false),
            variant: "secondary",
          },
        ]}
        message={decision.declineMessage}
        onDismiss={() => setConfirmDecline(false)}
        title={`Decline ${detail.name}?`}
        visible={confirmDecline}
      />
    </>
  );
};

const styles = StyleSheet.create({
  dot: { borderRadius: 4, height: 8, width: 8 },
  header: { marginBottom: 20, marginTop: 8 },
  headerStatus: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    marginTop: 8,
  },
  identityMeta: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  missing: { alignItems: "center", paddingTop: 80 },
  missingDetail: { marginTop: 4 },
});
