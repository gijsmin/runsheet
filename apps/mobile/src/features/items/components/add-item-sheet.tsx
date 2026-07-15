import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import type { EventDateRow } from "@/features/attendees/hooks/use-attendee-detail";
import { formatEventDate } from "@/features/attendees/lib/format-event-date";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { Icon } from "@/ui/icon";
import { ListRow } from "@/ui/list-row";
import { MotionPressable } from "@/ui/motion";
import { SearchField } from "@/ui/search-field";
import { RunsheetSheet } from "@/ui/sheet";
import { Stepper } from "@/ui/stepper";
import { AppText } from "@/ui/text";
import type { CatalogItem } from "../item.types";
import {
  type AddItemSelection,
  addItemsSummary,
  addItemsUnitCount,
} from "../lib/add-item-selection";
import { addItemRowModel, defaultAssignDateId } from "../lib/item-availability";

type AddItemSheetProps = {
  visible: boolean;
  onClose: () => void;
  catalog: readonly CatalogItem[];
  attendee: { guestlistId: string | null; eventDateIds: readonly string[] };
  dates: readonly EventDateRow[];
  timezone: string;
  /** Event-wide unit usage keyed `itemId:eventDateId` (availability info). */
  usedByItemDate: ReadonlyMap<string, number>;
  /** This attendee's live unit count per item ("N currently assigned"). */
  attendeeUnitsByItem: ReadonlyMap<string, number>;
  /** The operator lacks item.approve, so new units will land as PENDING. */
  willRequireApproval: boolean;
  onSubmit: (selections: readonly AddItemSelection[]) => void;
};

const SEARCHABLE_FROM = 6;
const MAX_QUANTITY = 250;

type Draft = { quantity: number; eventDateId: string | null };

/**
 * Batch item picker: check items, adjust quantities and applicable dates, then
 * commit everything with one CTA (one local transaction). An item the attendee
 * can't have is shown greyed with the reason rather than hidden: "why isn't
 * the wristband here?" is a question the operator will otherwise ask a manager.
 */
export const AddItemSheet = ({
  visible,
  onClose,
  catalog,
  attendee,
  dates,
  timezone,
  usedByItemDate,
  attendeeUnitsByItem,
  willRequireApproval,
  onSubmit,
}: AddItemSheetProps) => {
  const { theme } = useTheme();
  const [search, setSearch] = useState("");
  const [drafts, setDrafts] = useState<ReadonlyMap<string, Draft>>(new Map());

  useEffect(() => {
    if (!visible) return;
    setSearch("");
    setDrafts(new Map());
  }, [visible]);

  const dateLabel = (id: string): string => {
    const date = dates.find((candidate) => candidate.id === id);
    if (!date) return id;
    return date.name ?? formatEventDate(date.startsAt, timezone);
  };

  const term = search.trim().toLowerCase();
  const visibleItems = term
    ? catalog.filter((item) => item.name.toLowerCase().includes(term))
    : catalog;

  const setDraft = (itemId: string, draft: Draft | null) => {
    setDrafts((previous) => {
      const next = new Map(previous);
      if (draft) next.set(itemId, draft);
      else next.delete(itemId);
      return next;
    });
  };

  const selections: AddItemSelection[] = catalog.flatMap((item) => {
    const draft = drafts.get(item.id);
    if (!draft || draft.quantity === 0) return [];
    return [{ item, eventDateId: draft.eventDateId, quantity: draft.quantity }];
  });
  const unitCount = addItemsUnitCount(selections);

  return (
    <RunsheetSheet
      footer={
        <View style={styles.footer}>
          {selections.length > 0 ? (
            <AppText
              color="secondaryText"
              numberOfLines={1}
              style={styles.summary}
              variant="secondaryBody"
            >
              {addItemsSummary(selections)}
            </AppText>
          ) : null}
          <Button
            disabled={unitCount === 0}
            label={
              unitCount === 0
                ? "Add items"
                : `Add ${unitCount} ${unitCount === 1 ? "item" : "items"}`
            }
            onPress={() => onSubmit(selections)}
          />
        </View>
      }
      headerAccessory={
        <MotionPressable
          accessibilityLabel="Cancel"
          accessibilityRole="button"
          hitSlop={8}
          onPress={onClose}
        >
          <AppText color="accentText" variant="body">
            Cancel
          </AppText>
        </MotionPressable>
      }
      onClose={onClose}
      title="Add item"
      visible={visible}
    >
      <ScrollView keyboardShouldPersistTaps="handled">
        <View style={{ paddingHorizontal: theme.layout.sheetInsetH }}>
          {catalog.length >= SEARCHABLE_FROM ? (
            <View style={styles.search}>
              <SearchField
                accessibilityLabel="Search items"
                onChangeText={setSearch}
                placeholder="Search items"
                value={search}
              />
            </View>
          ) : null}

          {visibleItems.map((item, index) => (
            <AddItemRow
              attendee={attendee}
              attendeeUnitsByItem={attendeeUnitsByItem}
              dateLabel={dateLabel}
              dates={dates}
              draft={drafts.get(item.id) ?? null}
              item={item}
              key={item.id}
              onDraftChange={(draft) => setDraft(item.id, draft)}
              separator={index < visibleItems.length - 1}
              usedByItemDate={usedByItemDate}
              willRequireApproval={willRequireApproval}
            />
          ))}

          {visibleItems.length === 0 ? (
            <View style={styles.empty}>
              <AppText color="secondaryText" variant="listSecondary">
                No items match that search.
              </AppText>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </RunsheetSheet>
  );
};

type AddItemRowProps = {
  item: CatalogItem;
  attendee: { guestlistId: string | null; eventDateIds: readonly string[] };
  dates: readonly EventDateRow[];
  usedByItemDate: ReadonlyMap<string, number>;
  attendeeUnitsByItem: ReadonlyMap<string, number>;
  willRequireApproval: boolean;
  draft: Draft | null;
  separator: boolean;
  dateLabel: (id: string) => string;
  onDraftChange: (draft: Draft | null) => void;
};

const AddItemRow = ({
  item,
  attendee,
  dates,
  usedByItemDate,
  attendeeUnitsByItem,
  willRequireApproval,
  draft,
  separator,
  dateLabel,
  onDraftChange,
}: AddItemRowProps) => {
  const { theme } = useTheme();
  const [pickingDate, setPickingDate] = useState(false);
  const state = addItemRowModel(
    item,
    attendee,
    usedByItemDate,
    attendeeUnitsByItem,
    draft?.eventDateId ?? null,
  );
  const checked = draft !== null;

  const toggle = () => {
    if (state.kind !== "selectable") return;
    if (checked) {
      onDraftChange(null);
      return;
    }
    onDraftChange({
      quantity: 1,
      eventDateId: state.requiresDate
        ? defaultAssignDateId(state.eligibleDateIds, dates, new Date())
        : null,
    });
  };

  const subtitleBits: { text: string; color: string }[] = [];
  if (state.kind === "notEligible") {
    subtitleBits.push({
      text: state.reason,
      color: theme.colors.secondaryText,
    });
  } else if (state.kind === "noneAvailable") {
    subtitleBits.push({
      text: "None available",
      color: theme.colors.secondaryText,
    });
  } else {
    if (state.currentlyAssigned > 0) {
      subtitleBits.push({
        text: `${state.currentlyAssigned} currently assigned`,
        color: theme.colors.secondaryText,
      });
    } else if (state.available !== null) {
      subtitleBits.push({
        text: `${state.available} available`,
        color: theme.colors.secondaryText,
      });
    }
    if (checked && state.currentlyAssigned > 0 && draft) {
      subtitleBits.push({
        text: `New total ${state.currentlyAssigned + draft.quantity}`,
        color: theme.colors.success,
      });
    }
    if (checked && willRequireApproval) {
      subtitleBits.push({
        text: "Will require approval",
        color: theme.colors.pendingApproval,
      });
    }
  }

  const disabled = state.kind !== "selectable";
  const maxQuantity =
    state.kind === "selectable" && state.available !== null
      ? Math.max(1, state.available)
      : MAX_QUANTITY;

  return (
    <View
      style={[
        styles.row,
        separator && {
          borderBottomColor: theme.colors.border,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
        disabled && styles.disabledRow,
      ]}
    >
      <View style={styles.rowMain}>
        <Pressable
          accessibilityLabel={`${item.name}${disabled ? ", unavailable" : ""}`}
          accessibilityRole="checkbox"
          accessibilityState={{ checked, disabled }}
          disabled={disabled}
          onPress={toggle}
          style={styles.rowIdentity}
        >
          <View
            style={[
              styles.checkbox,
              {
                backgroundColor: checked
                  ? theme.colors.accent
                  : theme.colors.subtleSurface,
                borderColor: checked
                  ? theme.colors.accent
                  : theme.colors.strongBorder,
              },
            ]}
          >
            {checked ? (
              <Icon color={theme.colors.onAccent} name="checkmark" size="sm" />
            ) : null}
          </View>
          <View style={styles.rowBody}>
            <AppText numberOfLines={1} variant="listPrimary">
              {item.name}
            </AppText>
            {subtitleBits.map((bit) => (
              <AppText
                key={bit.text}
                style={{ color: bit.color }}
                variant="listSecondary"
              >
                {bit.text}
              </AppText>
            ))}
          </View>
        </Pressable>

        {checked && draft && state.kind === "selectable" ? (
          <Stepper
            accessibilityLabel={`quantity of ${item.name}`}
            max={maxQuantity}
            min={1}
            onChange={(quantity) => onDraftChange({ ...draft, quantity })}
            value={draft.quantity}
          />
        ) : null}
      </View>

      {checked && draft && state.kind === "selectable" && state.requiresDate ? (
        <>
          <MotionPressable
            accessibilityLabel={`Applicable date: ${draft.eventDateId ? dateLabel(draft.eventDateId) : "choose"}`}
            accessibilityRole="button"
            onPress={() => setPickingDate(true)}
            style={[
              styles.dateChip,
              { backgroundColor: theme.colors.subtleSurface },
            ]}
          >
            <Icon
              color={theme.colors.secondaryText}
              name="calendar-outline"
              size="sm"
            />
            <AppText color="secondaryText" variant="listSecondary">
              Applicable date
            </AppText>
            <AppText variant="listSecondary">
              {` · ${draft.eventDateId ? dateLabel(draft.eventDateId) : "Choose"}`}
            </AppText>
            <Icon
              color={theme.colors.mutedText}
              name="chevron-forward"
              size="sm"
            />
          </MotionPressable>

          <RunsheetSheet
            onClose={() => setPickingDate(false)}
            title="Applicable date"
            visible={pickingDate}
          >
            <View style={styles.dateSheetBody}>
              {state.eligibleDateIds.map((dateId) => (
                <ListRow
                  accessibilityRole="radio"
                  key={dateId}
                  onPress={() => {
                    onDraftChange({ ...draft, eventDateId: dateId });
                    setPickingDate(false);
                  }}
                  right={
                    draft.eventDateId === dateId ? (
                      <Icon color={theme.colors.accentText} name="checkmark" />
                    ) : undefined
                  }
                  selected={draft.eventDateId === dateId}
                  title={dateLabel(dateId)}
                />
              ))}
            </View>
          </RunsheetSheet>
        </>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  checkbox: {
    alignItems: "center",
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    height: 28,
    justifyContent: "center",
    width: 28,
  },
  dateChip: {
    alignItems: "center",
    alignSelf: "flex-start",
    borderRadius: 10,
    flexDirection: "row",
    gap: 6,
    marginLeft: 40,
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  dateSheetBody: { paddingBottom: 8 },
  disabledRow: { opacity: 0.5 },
  empty: { paddingVertical: 20 },
  footer: { gap: 10 },
  row: { paddingVertical: 10 },
  rowBody: { flex: 1, gap: 2 },
  rowIdentity: {
    alignItems: "center",
    flex: 1,
    flexDirection: "row",
    gap: 12,
  },
  rowMain: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
  },
  search: { marginBottom: 12 },
  summary: { textAlign: "left" },
});
