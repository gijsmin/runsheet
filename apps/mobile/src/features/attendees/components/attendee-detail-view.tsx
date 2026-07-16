import { useRouter } from "expo-router";
import { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { featureFlags } from "@/config/feature-flags";
import { useActiveEvent } from "@/features/events/hooks/use-active-event";
import { useEventPermissions } from "@/features/events/hooks/use-event-permissions";
import { useSelectedEventDate } from "@/features/events/hooks/use-selected-event-date";
import { AttendeeItemsSection } from "@/features/items/components/attendee-items-section";
import { usePendingUnitCount } from "@/features/items/hooks/use-attendee-items";
import { canReadItems } from "@/features/items/lib/item-permissions";
import { useActiveWorkspace } from "@/features/workspaces/active-workspace-provider";
import { userMessage } from "@/lib/app-error";
import { parseConflictRecord } from "@/sync/conflict-repository";
import { isConnected, useSyncStatus } from "@/sync/sync-status-store";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { DeliveryStatus } from "@/ui/delivery-status";
import { Dialog } from "@/ui/dialog";
import { Icon } from "@/ui/icon";
import { LabelValueRow } from "@/ui/label-value-row";
import { MotionPressable } from "@/ui/motion";
import { Screen } from "@/ui/screen";
import { ScreenHeader } from "@/ui/screen-header";
import { Section } from "@/ui/section";
import { Status } from "@/ui/status";
import { AppText } from "@/ui/text";
import { useAttendeeDetail } from "../hooks/use-attendee-detail";
import { useAttendeeStatusAction } from "../hooks/use-attendee-status-action";
import { useAttendeeSyncIssues } from "../hooks/use-attendee-sync-issues";
import { useCheckInAction } from "../hooks/use-check-in-action";
import { useEventGuestlists } from "../hooks/use-event-guestlists";
import { conflictFieldPresentations } from "../lib/attendee-conflict-presentation";
import {
  attendeeDecisionModel,
  checkInPanelModel,
  checkInPanelState,
  deliveryState,
} from "../lib/attendee-presentation";
import { formatEventDate } from "../lib/format-event-date";
import {
  AttendeeConflictBanner,
  AttendeeConflictReview,
  conflictFlaggedFieldIds,
  unanchoredConflictFields,
} from "./attendee-conflict-review";
import { AttendeeIdBadge } from "./attendee-id-badge";
import { AttendeeRemarksSection } from "./attendee-remarks-section";
import { AttendeeSyncIssuesCard } from "./attendee-sync-issues";
import { CheckInAnywaySheet } from "./check-in-anyway-sheet";
import { CheckInPanel } from "./check-in-panel";
import { CustomFieldValuesSection } from "./custom-field-values-section";
import { GuestlistMarker } from "./guestlist-marker";
import { RelatedAttendeesSection } from "./related-attendees-section";

type AttendeeDetailViewProps = {
  localId: string;
  /** Rendered inside a split-view pane — skips the in-content header. */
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
  const selectedDate = useSelectedEventDate(activeEvent);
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
  const eventGuestlists = useEventGuestlists(detail?.eventId ?? null);
  const syncIssues = useAttendeeSyncIssues(localId, activeScope);
  const [confirmDecline, setConfirmDecline] = useState(false);
  const [pickingOtherDate, setPickingOtherDate] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  const canEdit =
    detail !== null &&
    detail !== undefined &&
    permissions.includes("attendee.update");
  const editAction = {
    icon: "pencil" as const,
    label: "Edit",
    onPress: () => router.push(`/attendees/${localId}/edit`),
  };
  // Embedded (split-view pane): no back and no header row — the roster is
  // beside it, and Edit sits inline on the name line instead.
  const header = embedded ? null : (
    <ScreenHeader
      leading={{
        backIcon: true,
        label: "Attendees",
        onPress: () => router.back(),
      }}
      {...(canEdit ? { trailing: editAction } : {})}
    />
  );

  if (error) {
    return (
      <Screen edges={["top", "left", "right"]}>
        {header}
        <AppText color="destructive">{userMessage(error)}</AppText>
      </Screen>
    );
  }
  if (detail === undefined) {
    return <Screen edges={["top", "left", "right"]}>{header}</Screen>;
  }
  if (detail === null) {
    return (
      <Screen edges={["top", "left", "right"]}>
        {header}
        <View style={styles.missing}>
          <AppText variant="bodyEmphasis">Attendee not found</AppText>
          <AppText color="secondaryText" style={styles.missingDetail}>
            It may have been removed from this event.
          </AppText>
        </View>
      </Screen>
    );
  }

  const delivery = deliveryState({
    syncStatus: detail.syncStatus,
    deletedRemotely: detail.deletedRemotely,
    connected,
  });
  const timezone =
    events.find((event) => event.id === detail.eventId)?.timezone ?? "UTC";

  const checkedInDateIds = new Set(
    detail.activeCheckIns.map((checkIn) => checkIn.eventDateId),
  );
  const panel = checkInPanelModel({
    allDates: dates.map((date) => ({
      id: date.id,
      label: date.name ?? formatEventDate(date.startsAt, timezone),
      day: date.startsAt,
    })),
    attendedIds: new Set(detail.eventDateIds),
    checkedInDateIds,
  });
  const panelState = checkInPanelState({
    status: detail.status,
    canPerform: permissions.includes("checkin.perform"),
    canUndo: permissions.includes("checkin.undo"),
  });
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
  const conflictContext = {
    customFields: detail.guestlist.customFields,
    guestlists: eventGuestlists,
    dates,
    timezone,
  };
  const parsedConflict = syncIssues.conflict
    ? parseConflictRecord(syncIssues.conflict)
    : null;
  const conflictPresentations = parsedConflict
    ? conflictFieldPresentations(parsedConflict, conflictContext)
    : [];
  const flaggedFieldIds = conflictFlaggedFieldIds(conflictPresentations);
  const emailFlagged = conflictPresentations.some(
    (presentation) => presentation.anchor.kind === "email",
  );
  const bannerFields = unanchoredConflictFields(conflictPresentations);

  return (
    <>
      {/* Capped like the sheets (560pt) so the grouped cards read as a
          centered form on iPad panes instead of stretching edge to edge. */}
      <Screen edges={["top", "left", "right"]} maxContentWidth={560} scroll>
        {header}
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <AppText
              accessibilityRole="header"
              style={styles.titleText}
              variant="largeTitle"
            >
              {detail.name}
            </AppText>
            {embedded && canEdit ? (
              <MotionPressable
                accessibilityLabel={`Edit ${detail.name}`}
                accessibilityRole="button"
                hitSlop={8}
                onPress={editAction.onPress}
                style={styles.inlineEdit}
              >
                <Icon color={theme.colors.accentText} name="pencil" size="sm" />
                <AppText color="accentText" variant="body">
                  Edit
                </AppText>
              </MotionPressable>
            ) : null}
          </View>
          {/* One compact identity line: [VOL-22] ● Volunteers · Approved.
              A viewer without guestlist access has no name to show — drop the
              marker and separator with it rather than leaving them dangling. */}
          <View style={styles.identityMeta}>
            <AttendeeIdBadge displayId={detail.displayId} />
            {detail.guestlist.name ? (
              <>
                <GuestlistMarker
                  color={detail.guestlist.color}
                  guestlistId={detail.guestlist.id}
                />
                <AppText color="secondaryText" variant="secondaryBody">
                  {detail.guestlist.name}
                </AppText>
                <AppText color="mutedText" variant="secondaryBody">
                  ·
                </AppText>
              </>
            ) : null}
            <Status
              kind={
                detail.status === "APPROVED"
                  ? "success"
                  : detail.status === "DECLINED"
                    ? "destructive"
                    : "pendingApproval"
              }
              label={
                detail.status === "PENDING"
                  ? "Pending approval"
                  : detail.status === "DECLINED"
                    ? "Declined"
                    : "Approved"
              }
              textOnly
            />
            {/* Offline-pending is annotated on the affected rows themselves
                ("Saved on this device" beside the check-in time); a header
                chip here would double-flag it. Conflicts and failures still
                get the header treatment. */}
            {delivery === "healthy" || delivery === "offlinePending" ? null : (
              <DeliveryStatus showLabel state={delivery} />
            )}
          </View>
        </View>

        {bannerFields.length > 0 ? (
          <AttendeeConflictBanner
            fields={bannerFields}
            onReview={() => setReviewOpen(true)}
          />
        ) : null}

        <AttendeeSyncIssuesCard
          localId={detail.localId}
          onChanged={() => {}}
          syncScope={syncScope}
        />

        {showApproval ? (
          <View
            style={[
              styles.reviewBanner,
              { backgroundColor: theme.colors.pendingApprovalSubtle },
            ]}
          >
            <AppText variant="bodyEmphasis">Needs review</AppText>
            <AppText
              style={[
                styles.reviewBody,
                { color: theme.colors.pendingApproval },
              ]}
              variant="secondaryBody"
            >
              Approve or decline before check-in.
            </AppText>
            {pendingItemCount > 0 ? (
              <AppText
                color="secondaryText"
                style={styles.reviewNote}
                variant="caption"
              >
                {decision.note}
              </AppText>
            ) : null}
            <View style={styles.reviewActions}>
              {canApprove ? (
                <Button
                  label="Approve"
                  onPress={() =>
                    statusAction("approve", {
                      includeItems: decision.includeItems,
                    })
                  }
                  size="sm"
                />
              ) : null}
              {canDecline ? (
                <MotionPressable
                  accessibilityLabel="Decline attendee"
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => setConfirmDecline(true)}
                  style={styles.declineAction}
                >
                  <AppText
                    style={{ color: theme.colors.pendingApproval }}
                    variant="button"
                  >
                    Decline
                  </AppText>
                </MotionPressable>
              ) : null}
            </View>
          </View>
        ) : null}

        <CheckInPanel
          activeCheckIns={detail.activeCheckIns}
          canPerform={permissions.includes("checkin.perform")}
          canUndo={permissions.includes("checkin.undo")}
          onCheckIn={checkInAction.checkIn}
          onUndo={checkInAction.undo}
          rows={panel.rows}
          selectedDateId={selectedDate.selectedDateId}
          state={
            panelState.kind === "actionable"
              ? "actionable"
              : panelState.kind === "awaitingApproval"
                ? "awaitingApproval"
                : "blocked"
          }
          timezone={timezone}
          {...(panelState.kind === "blocked"
            ? { blockedReason: panelState.reason }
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
            selectedDateId={selectedDate.selectedDateId}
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

        {permissions.includes("attendee.related.view") ? (
          <RelatedAttendeesSection
            attendeeLocalId={detail.localId}
            dates={dates}
            syncScope={syncScope}
            timezone={timezone}
          />
        ) : null}

        <CustomFieldValuesSection
          customFields={detail.guestlist.customFields}
          flaggedFieldIds={flaggedFieldIds}
          onReviewField={() => setReviewOpen(true)}
          values={detail.customFieldValues}
        />

        <Section title="Contact">
          <LabelValueRow
            flagged={emailFlagged}
            label="Email"
            {...(emailFlagged ? { onReview: () => setReviewOpen(true) } : {})}
            value={detail.email ?? "No email"}
            valueColor={detail.email ? "accentText" : "mutedText"}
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

      <AttendeeConflictReview
        conflict={syncIssues.conflict}
        onClose={() => setReviewOpen(false)}
        presentations={conflictPresentations}
        syncScope={syncScope}
        visible={reviewOpen}
      />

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
  declineAction: {
    justifyContent: "center",
    minHeight: 36,
    paddingHorizontal: 8,
  },
  header: { marginBottom: 20, marginTop: 12 },
  inlineEdit: {
    alignItems: "center",
    flexDirection: "row",
    gap: 5,
    minHeight: 44,
  },
  titleRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  titleText: { flexShrink: 1 },
  identityMeta: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  missing: { alignItems: "center", paddingTop: 80 },
  missingDetail: { marginTop: 4 },
  reviewBanner: {
    borderRadius: 12,
    marginBottom: 24,
    padding: 16,
  },
  reviewActions: {
    alignItems: "center",
    flexDirection: "row",
    gap: 20,
    marginTop: 14,
  },
  reviewBody: { marginTop: 4 },
  reviewNote: { marginTop: 6 },
});
