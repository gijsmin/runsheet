import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useLocalQuery } from "@/db/use-local-query";
import type { EventDateRow } from "@/features/attendees/hooks/use-attendee-detail";
import { formatEventDate } from "@/features/attendees/lib/format-event-date";
import { isConnected, useSyncStatus } from "@/sync/sync-status-store";
import type { OutboxActionScope } from "@/sync/use-after-outbox-change";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { DeliveryStatus } from "@/ui/delivery-status";
import { Section } from "@/ui/section";
import { Stepper } from "@/ui/stepper";
import { AppText } from "@/ui/text";
import { useAttendeeItems, useItemActions } from "../hooks/use-attendee-items";
import { selectionKey } from "../lib/add-item-selection";
import {
  type ItemGroup,
  itemGroupAccessibilityLabel,
  itemGroupSummary,
  itemGroupSummaryTone,
} from "../lib/item-grouping";
import { countAssignedByItem } from "../repositories/assigned-item-repository";
import { AddItemSheet } from "./add-item-sheet";
import { ItemQuantitySheet } from "./item-quantity-sheet";

type AttendeeItemsSectionProps = {
  attendeeLocalId: string;
  guestlistId: string | null;
  attendeeStatus: string;
  attendeeEventDateIds: readonly string[];
  dates: readonly EventDateRow[];
  timezone: string;
  permissions: readonly string[];
  syncScope: OutboxActionScope;
  /** The overview's selected event date — the Add sheet's starting scope. */
  selectedDateId: string | null;
};

/**
 * The attendee's items. Quantity is a count of unit rows, not a column, so every
 * number here is derived and every control resolves to a set of unit ids.
 */
export const AttendeeItemsSection = ({
  attendeeLocalId,
  guestlistId,
  attendeeStatus,
  attendeeEventDateIds,
  dates,
  timezone,
  permissions,
  syncScope,
  selectedDateId,
}: AttendeeItemsSectionProps) => {
  const { theme } = useTheme();
  const connected = isConnected(useSyncStatus());
  const { groups, catalog } = useAttendeeItems(attendeeLocalId, syncScope);
  // Event-wide usage for the add sheet's "N available" info.
  const usedByItemDate = useLocalQuery(
    (db) => countAssignedByItem(db, syncScope),
    [syncScope.workspaceId, syncScope.eventId],
    [`attendees:${syncScope.eventId}`],
  );

  const canAssign = permissions.includes("item.assign");
  const canApprove = permissions.includes("item.approve");
  const canIssue = permissions.includes("item.issue");
  // While the attendee is pending, the footer decision owns item review — two
  // competing approval surfaces would race each other. Issuing is independent
  // of attendee status and stays.
  const canReviewHere = canApprove && attendeeStatus !== "PENDING";
  const actions = useItemActions({
    localId: attendeeLocalId,
    syncScope,
    canApprove,
  });

  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<ItemGroup | null>(null);

  const itemById = new Map(catalog.map((item) => [item.id, item]));
  // The bulk action earns its place only when it covers more than any single
  // row's own control — i.e. eligible units span several groups.
  const withPending = canIssue && canReviewHere;
  const involvedGroups = groups.filter(
    (group) =>
      group.issuableIds.length + (withPending ? group.pendingIds.length : 0) >
      0,
  );
  const bulkPendingCount = withPending
    ? involvedGroups.reduce((sum, group) => sum + group.pendingIds.length, 0)
    : 0;
  const bulkIssueCount =
    involvedGroups.reduce((sum, group) => sum + group.issuableIds.length, 0) +
    bulkPendingCount;
  const showIssueAll = canIssue && involvedGroups.length > 1;
  const dateLabel = (eventDateId: string | null): string | null => {
    if (!eventDateId) return null;
    const date = dates.find((candidate) => candidate.id === eventDateId);
    if (!date) return null;
    return date.name ?? formatEventDate(date.startsAt, timezone);
  };

  return (
    <>
      <Section
        title="Assigned items"
        {...(canAssign && catalog.length > 0
          ? {
              action: (
                <Button
                  accessibilityLabel="Add an item"
                  label="Add"
                  onPress={() => setAdding(true)}
                  size="sm"
                  variant="ghost"
                />
              ),
            }
          : {})}
      >
        {groups.length === 0 ? (
          <View style={styles.empty}>
            <AppText color="secondaryText" variant="caption">
              {canAssign
                ? "No items assigned yet."
                : "No items assigned to this attendee."}
            </AppText>
          </View>
        ) : (
          groups.map((group, index) => (
            <ItemRow
              canApprove={canReviewHere}
              canIssue={canIssue}
              connected={connected}
              dateLabel={dateLabel(group.eventDateId)}
              group={group}
              key={group.key}
              onApprove={() =>
                actions.unitAction(
                  "ITEM_APPROVE",
                  group,
                  group.pendingIds,
                  `Approved ${group.itemName}`,
                )
              }
              onApproveAndIssue={() => actions.approveAndIssue(group)}
              onDecline={() =>
                actions.unitAction(
                  "ITEM_DECLINE",
                  group,
                  group.pendingIds,
                  `Declined ${group.itemName}`,
                )
              }
              onEdit={
                // Quantity edits assign (up) or remove/revoke (down); a viewer
                // with neither permission gets a plain row, not a dead sheet.
                itemById.has(group.itemId) && (canAssign || canApprove)
                  ? () => setEditing(group)
                  : undefined
              }
              onIssuedChange={(next) => {
                const delta = next - group.issued;
                if (delta > 0) {
                  actions.unitAction(
                    "ITEM_ISSUE",
                    group,
                    group.issuableIds.slice(0, delta),
                    `Issued ${next} of ${group.approved} ${group.itemName}`,
                  );
                } else if (delta < 0) {
                  actions.unitAction(
                    "ITEM_UNDO_ISSUE",
                    group,
                    group.issuedIds.slice(0, -delta),
                    `Issued ${next} of ${group.approved} ${group.itemName}`,
                  );
                }
              }}
              separator={index < groups.length - 1 || showIssueAll}
              theme={theme}
            />
          ))
        )}
        {showIssueAll ? (
          <View style={styles.bulk}>
            <Button
              accessibilityLabel={
                bulkPendingCount > 0
                  ? "Approve and issue all available items"
                  : "Issue all remaining items"
              }
              label={
                bulkPendingCount > 0
                  ? "Approve & issue all available"
                  : `Issue all (${bulkIssueCount})`
              }
              onPress={() => actions.issueAll(groups, withPending)}
              variant="secondary"
            />
          </View>
        ) : null}
      </Section>

      <AddItemSheet
        attendee={{ guestlistId, eventDateIds: attendeeEventDateIds }}
        attendeeUnitsByItemDate={
          new Map(
            groups.map((group) => [
              selectionKey(group.itemId, group.eventDateId),
              group.assigned,
            ]),
          )
        }
        catalog={catalog}
        dates={dates}
        initialDateId={selectedDateId}
        onClose={() => setAdding(false)}
        onSubmit={(selections) => {
          actions.assignBatch(selections);
          setAdding(false);
        }}
        timezone={timezone}
        usedByItemDate={usedByItemDate.data ?? new Map<string, number>()}
        visible={adding}
        willRequireApproval={!canApprove}
      />

      <ItemQuantitySheet
        canApprove={canApprove}
        canAssign={canAssign}
        group={editing}
        onClose={() => setEditing(null)}
        onSubmit={(group, quantity) => {
          const item = itemById.get(group.itemId);
          if (item) actions.setQuantity(group, item, quantity);
          setEditing(null);
        }}
        visible={editing !== null}
      />
    </>
  );
};

type ItemRowProps = {
  group: ItemGroup;
  dateLabel: string | null;
  connected: boolean;
  canApprove: boolean;
  canIssue: boolean;
  separator: boolean;
  theme: ReturnType<typeof useTheme>["theme"];
  onEdit: (() => void) | undefined;
  onApprove: () => void;
  onApproveAndIssue: () => void;
  onDecline: () => void;
  onIssuedChange: (issued: number) => void;
};

const ItemRow = ({
  group,
  dateLabel,
  connected,
  canApprove,
  canIssue,
  separator,
  theme,
  onEdit,
  onApprove,
  onApproveAndIssue,
  onDecline,
  onIssuedChange,
}: ItemRowProps) => {
  const rawSummary = itemGroupSummary(group);
  // The outlined Issue button already says "not issued"; with a date line the
  // extra state label just repeats it (matches the approved design).
  const summary = rawSummary === "Not issued" && dateLabel ? null : rawSummary;
  const tone = itemGroupSummaryTone(group);
  const summaryColor =
    tone === "success"
      ? theme.colors.success
      : tone === "pendingApproval"
        ? theme.colors.pendingApproval
        : theme.colors.secondaryText;
  // Only a unit the server knows about can be issued, so the ceiling is what is
  // approved AND acknowledged — not the optimistic count on screen.
  const issueCeiling = group.issued + group.issuableIds.length;
  const awaitingOnly =
    group.pendingIds.length > 0 && issueCeiling === 0 && !canApprove;

  return (
    <View
      style={[
        styles.row,
        separator && {
          borderBottomColor: theme.colors.border,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
      ]}
    >
      <View style={styles.main}>
        <Pressable
          accessibilityHint={onEdit ? "Change the quantity" : undefined}
          accessibilityLabel={itemGroupAccessibilityLabel(group)}
          accessibilityRole={onEdit ? "button" : undefined}
          disabled={!onEdit}
          onPress={onEdit}
          style={styles.identity}
        >
          <View style={styles.body}>
            <AppText numberOfLines={1} variant="listPrimary">
              {group.itemName}
            </AppText>
            <View style={styles.meta}>
              {summary ? (
                <AppText
                  style={{ color: summaryColor }}
                  variant="listSecondary"
                >
                  {summary}
                </AppText>
              ) : null}
              {group.unsyncedCount > 0 && !connected ? (
                <DeliveryStatus state="offlinePending" />
              ) : null}
            </View>
            {dateLabel ? (
              <AppText color="secondaryText" variant="listSecondary">
                {dateLabel}
              </AppText>
            ) : null}
          </View>
        </Pressable>

        {canIssue && issueCeiling > 0 ? (
          issueCeiling === 1 ? (
            <Button
              accessibilityLabel={
                group.issued === 1
                  ? `Undo issuing ${group.itemName}`
                  : `Issue ${group.itemName}`
              }
              label={group.issued === 1 ? "Undo" : "Issue"}
              onPress={() => onIssuedChange(group.issued === 1 ? 0 : 1)}
              size="sm"
              variant={group.issued === 1 ? "ghostMuted" : "secondary"}
            />
          ) : (
            <Stepper
              accessibilityLabel={`issued ${group.itemName}`}
              max={issueCeiling}
              min={0}
              onChange={onIssuedChange}
              value={group.issued}
            />
          )
        ) : awaitingOnly ? (
          <AppText color="mutedText" variant="secondaryBody">
            Not yet issuable
          </AppText>
        ) : null}
      </View>

      {group.pendingIds.length > 0 && canApprove ? (
        <View style={styles.approval}>
          {canIssue ? (
            // The door-side override: approve and hand over in one tap. The
            // decline path stays beside it for a rejected request.
            <Button
              accessibilityLabel={`Approve and issue ${group.itemName}`}
              label={
                group.pendingIds.length > 1
                  ? `Approve & issue ${group.pendingIds.length}`
                  : "Approve & issue"
              }
              onPress={onApproveAndIssue}
              size="sm"
            />
          ) : (
            <Button
              accessibilityLabel={`Approve ${group.itemName}`}
              label="Approve"
              onPress={onApprove}
              size="sm"
              variant="secondary"
            />
          )}
          <Button
            accessibilityLabel={`Decline ${group.itemName}`}
            label="Decline"
            onPress={onDecline}
            size="sm"
            variant="ghostDestructive"
          />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  approval: { flexDirection: "row", gap: 8, justifyContent: "flex-end" },
  body: { flex: 1 },
  bulk: { paddingVertical: 10 },
  empty: { paddingVertical: 14 },
  identity: {
    alignItems: "center",
    flex: 1,
    flexDirection: "row",
    gap: 12,
  },
  main: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 56,
  },
  meta: { alignItems: "center", flexDirection: "row", gap: 8, marginTop: 2 },
  row: { gap: 8, paddingVertical: 8 },
});
