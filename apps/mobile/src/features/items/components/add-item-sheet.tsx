import { useEffect, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { formatEventDate } from "@/features/attendees/lib/format-event-date";
import {
  type EventDateRow,
  eventDateLabel,
  isEventDateToday,
} from "@/features/events/lib/event-date-context";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { Icon } from "@/ui/icon";
import { MotionPressable } from "@/ui/motion";
import { SearchField } from "@/ui/search-field";
import { Section } from "@/ui/section";
import { RunsheetSheet } from "@/ui/sheet";
import { Stepper } from "@/ui/stepper";
import { AppText } from "@/ui/text";
import type { CatalogItem } from "../item.types";
import {
  type AddItemSelection,
  addItemsUnitCount,
  perDateSummaryLines,
  type SelectionKey,
  selectedUnitsForDate,
  selectionKey,
  toSelections,
} from "../lib/add-item-selection";
import {
  type AddItemSheetRow,
  addItemSheetRows,
  defaultAssignDateId,
} from "../lib/item-availability";

type AddItemSheetProps = {
  visible: boolean;
  onClose: () => void;
  catalog: readonly CatalogItem[];
  attendee: { guestlistId: string | null; eventDateIds: readonly string[] };
  dates: readonly EventDateRow[];
  timezone: string;
  /** Event-wide unit usage keyed `itemId:eventDateId` (availability info). */
  usedByItemDate: ReadonlyMap<string, number>;
  /** This attendee's live unit count per (item, date), keyed like usage. */
  attendeeUnitsByItemDate: ReadonlyMap<string, number>;
  /** The overview's selected event date — the sheet's starting scope. */
  initialDateId: string | null;
  /** The operator lacks item.approve, so new units will land as PENDING. */
  willRequireApproval: boolean;
  onSubmit: (selections: readonly AddItemSelection[]) => void;
};

const SEARCHABLE_FROM = 6;

const SECTION_TITLES: Record<
  Extract<AddItemSheetRow, { kind: "selectable" }>["section"] | "unavailable",
  string
> = {
  available: "Available",
  eventWide: "Event-wide",
  alreadyAssigned: "Already assigned",
  unavailable: "Unavailable",
};

const SECTION_ORDER = [
  "available",
  "eventWide",
  "alreadyAssigned",
  "unavailable",
] as const;

/**
 * Batch item picker scoped to one assigning date at a time. The date switcher
 * up top re-filters the catalog; staged quantities are keyed per (item, date),
 * so switching dates loses nothing and one CTA commits every scope in one
 * local transaction. An item the attendee can't have is shown greyed with the
 * reason rather than hidden: "why isn't the wristband here?" is a question the
 * operator will otherwise ask a manager.
 */
export const AddItemSheet = ({
  visible,
  onClose,
  catalog,
  attendee,
  dates,
  timezone,
  usedByItemDate,
  attendeeUnitsByItemDate,
  initialDateId,
  willRequireApproval,
  onSubmit,
}: AddItemSheetProps) => {
  const { theme } = useTheme();
  const [search, setSearch] = useState("");
  const [drafts, setDrafts] = useState<ReadonlyMap<SelectionKey, number>>(
    new Map(),
  );
  const [assigningDateId, setAssigningDateId] = useState<string | null>(null);

  const attendeeDates = dates.filter((date) =>
    attendee.eventDateIds.includes(date.id),
  );

  const openContext = useRef({ attendee, dates, initialDateId });
  openContext.current = { attendee, dates, initialDateId };

  useEffect(() => {
    if (!visible) return;
    // Reset on open only — mid-session prop churn must not stomp the draft.
    const context = openContext.current;
    setSearch("");
    setDrafts(new Map());
    const attendedIds = context.dates
      .filter((date) => context.attendee.eventDateIds.includes(date.id))
      .map((date) => date.id);
    setAssigningDateId(
      context.initialDateId && attendedIds.includes(context.initialDateId)
        ? context.initialDateId
        : defaultAssignDateId(attendedIds, context.dates, new Date()),
    );
  }, [visible]);

  const dateLabel = (id: string): string => {
    const date = dates.find((candidate) => candidate.id === id);
    return date ? eventDateLabel(date, timezone) : id;
  };

  const setDraft = (key: SelectionKey, quantity: number) => {
    setDrafts((previous) => {
      const next = new Map(previous);
      if (quantity > 0) next.set(key, quantity);
      else next.delete(key);
      return next;
    });
  };

  const term = search.trim().toLowerCase();
  const visibleItems = term
    ? catalog.filter((item) => item.name.toLowerCase().includes(term))
    : catalog;

  const rows = addItemSheetRows(
    visibleItems,
    attendee,
    assigningDateId,
    usedByItemDate,
    attendeeUnitsByItemDate,
    dateLabel,
  );
  const rowsBySection = new Map<string, AddItemSheetRow[]>();
  for (const row of rows) {
    const section = row.kind === "unavailable" ? "unavailable" : row.section;
    const bucket = rowsBySection.get(section);
    if (bucket) bucket.push(row);
    else rowsBySection.set(section, [row]);
  }

  const selections = toSelections(drafts, catalog);
  const unitCount = addItemsUnitCount(selections);
  const summaryLines = perDateSummaryLines(
    selections,
    dates.map((date) => date.id),
    dateLabel,
  );

  return (
    <RunsheetSheet
      footer={
        <View style={styles.footer}>
          {summaryLines.length > 0 ? (
            <View style={styles.summary}>
              {summaryLines.map((line) => (
                <AppText
                  color="secondaryText"
                  key={line}
                  numberOfLines={1}
                  variant="listSecondary"
                >
                  {line}
                </AppText>
              ))}
            </View>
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
      subheader={
        attendeeDates.length > 0 ? (
          <AssigningDateSwitcher
            dates={attendeeDates}
            drafts={drafts}
            onSelect={setAssigningDateId}
            selectedDateId={assigningDateId}
            timezone={timezone}
          />
        ) : undefined
      }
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

          {SECTION_ORDER.map((section) => {
            const sectionRows = rowsBySection.get(section);
            if (!sectionRows || sectionRows.length === 0) return null;
            return (
              <Section compact key={section} title={SECTION_TITLES[section]}>
                {sectionRows.map((row, index) => (
                  <AddItemRow
                    draftQuantity={
                      row.kind === "selectable"
                        ? (drafts.get(
                            selectionKey(row.item.id, row.eventDateId),
                          ) ?? 0)
                        : 0
                    }
                    key={row.item.id}
                    onDraftChange={(quantity) => {
                      if (row.kind !== "selectable") return;
                      setDraft(
                        selectionKey(row.item.id, row.eventDateId),
                        quantity,
                      );
                    }}
                    row={row}
                    separator={index < sectionRows.length - 1}
                    willRequireApproval={willRequireApproval}
                  />
                ))}
              </Section>
            );
          })}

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

type AssigningDateSwitcherProps = {
  dates: readonly EventDateRow[];
  selectedDateId: string | null;
  timezone: string;
  drafts: ReadonlyMap<SelectionKey, number>;
  onSelect: (dateId: string) => void;
};

/**
 * "ASSIGNING FOR" scope control. With several dates it opens an anchored menu
 * (a nested transparent Modal — the same technique as the sheet itself, since
 * absolutely-positioned overlays inside the body ScrollView go hit-test-dead
 * on iOS) listing every attended date with its staged unit count.
 */
const AssigningDateSwitcher = ({
  dates,
  selectedDateId,
  timezone,
  drafts,
  onSelect,
}: AssigningDateSwitcherProps) => {
  const { theme } = useTheme();
  const [open, setOpen] = useState(false);
  const [anchorY, setAnchorY] = useState<number | null>(null);
  const triggerRef = useRef<View>(null);

  const selected =
    dates.find((date) => date.id === selectedDateId) ?? dates[0] ?? null;
  if (!selected) return null;

  const now = new Date();
  const switchable = dates.length > 1;
  const triggerLine = [
    eventDateLabel(selected, timezone),
    formatEventDate(selected.startsAt, timezone),
    ...(isEventDateToday(selected, timezone, now) ? ["Today"] : []),
  ].join(" · ");

  const openMenu = () => {
    triggerRef.current?.measureInWindow((_x, y, _width, height) => {
      setAnchorY(y + height + 6);
      setOpen(true);
    });
  };

  return (
    <View style={styles.switcher}>
      <AppText color="mutedText" variant="caption">
        {"ASSIGNING FOR"}
      </AppText>
      <Pressable
        accessibilityHint={switchable ? "Opens the event date menu" : undefined}
        accessibilityLabel={`Assigning for ${triggerLine}`}
        accessibilityRole={switchable ? "button" : undefined}
        disabled={!switchable}
        onPress={openMenu}
        ref={triggerRef}
        style={styles.switcherTrigger}
      >
        <AppText numberOfLines={1} style={styles.switcherLabel} variant="body">
          {triggerLine}
        </AppText>
        {switchable ? (
          <Icon
            color={theme.colors.mutedText}
            name="chevron-expand"
            size="sm"
          />
        ) : null}
      </Pressable>

      {open && anchorY !== null ? (
        <Modal
          animationType="none"
          onRequestClose={() => setOpen(false)}
          transparent
          visible
        >
          <Pressable
            accessibilityLabel="Close date menu"
            onPress={() => setOpen(false)}
            style={[
              styles.menuBackdrop,
              { backgroundColor: theme.colors.backdrop },
            ]}
          />
          <View style={[styles.menuWrap, { top: anchorY }]}>
            <View
              style={[
                styles.menu,
                {
                  backgroundColor: theme.colors.elevatedSurface,
                  borderRadius: theme.radius.lg,
                },
              ]}
            >
              {dates.map((date, index) => {
                const staged = selectedUnitsForDate(drafts, date.id);
                const isCurrent = date.id === selectedDateId;
                const subtitle = [
                  formatEventDate(date.startsAt, timezone),
                  ...(isEventDateToday(date, timezone, now) ? ["Today"] : []),
                ].join(" · ");
                return (
                  <Pressable
                    accessibilityLabel={`${eventDateLabel(date, timezone)}, ${subtitle}, ${
                      staged > 0 ? `${staged} selected` : "none selected"
                    }`}
                    accessibilityRole="menuitem"
                    accessibilityState={{ selected: isCurrent }}
                    key={date.id}
                    onPress={() => {
                      onSelect(date.id);
                      setOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.menuRow,
                      index < dates.length - 1 && {
                        borderBottomColor: theme.colors.border,
                        borderBottomWidth: StyleSheet.hairlineWidth,
                      },
                      pressed && { backgroundColor: theme.colors.pressedRow },
                    ]}
                  >
                    <View style={styles.menuRowBody}>
                      <AppText variant="listPrimary">
                        {eventDateLabel(date, timezone)}
                      </AppText>
                      <AppText color="secondaryText" variant="listSecondary">
                        {subtitle}
                      </AppText>
                    </View>
                    <AppText
                      color={staged > 0 ? "accentText" : "mutedText"}
                      variant="listSecondary"
                    >
                      {staged > 0 ? `${staged} selected` : "None"}
                    </AppText>
                    {isCurrent ? (
                      <Icon
                        color={theme.colors.accentText}
                        name="checkmark"
                        size="md"
                      />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
};

type AddItemRowProps = {
  row: AddItemSheetRow;
  draftQuantity: number;
  separator: boolean;
  willRequireApproval: boolean;
  onDraftChange: (quantity: number) => void;
};

const AddItemRow = ({
  row,
  draftQuantity,
  separator,
  willRequireApproval,
  onDraftChange,
}: AddItemRowProps) => {
  const { theme } = useTheme();
  const { item } = row;
  const selectable = row.kind === "selectable";
  const checked = draftQuantity > 0;
  const showStepper =
    selectable &&
    (row.section === "alreadyAssigned" || checked) &&
    row.maxAdd > 1;

  const subtitleBits: { text: string; color: string }[] = [];
  if (row.kind === "unavailable") {
    subtitleBits.push({ text: row.reason, color: theme.colors.secondaryText });
  } else if (row.section === "eventWide") {
    subtitleBits.push({
      text: "Applies to the full event",
      color: theme.colors.secondaryText,
    });
  } else if (row.section === "alreadyAssigned") {
    subtitleBits.push({
      text:
        row.assignedOnScope === 0
          ? "None assigned for this date"
          : `${row.assignedOnScope} assigned · add more`,
      color: theme.colors.secondaryText,
    });
  } else {
    subtitleBits.push({
      text: row.available === null ? "Available" : `${row.available} available`,
      color: theme.colors.secondaryText,
    });
  }
  if (selectable && checked && row.assignedOnScope > 0) {
    subtitleBits.push({
      text: `New total ${row.assignedOnScope + draftQuantity}`,
      color: theme.colors.success,
    });
  }
  if (selectable && checked && willRequireApproval) {
    subtitleBits.push({
      text: "Will require approval",
      color: theme.colors.pendingApproval,
    });
  }

  const toggle = () => {
    if (!selectable || row.maxAdd === 0) return;
    onDraftChange(checked ? 0 : 1);
  };

  return (
    <View
      style={[
        styles.row,
        separator && {
          borderBottomColor: theme.colors.border,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
        !selectable && styles.disabledRow,
      ]}
    >
      <Pressable
        accessibilityLabel={`${item.name}${selectable ? "" : ", unavailable"}`}
        accessibilityRole="checkbox"
        accessibilityState={{ checked, disabled: !selectable }}
        disabled={!selectable}
        onPress={toggle}
        style={styles.rowIdentity}
      >
        <View style={styles.rowBody}>
          <AppText numberOfLines={2} variant="listPrimary">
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

      {showStepper ? (
        <Stepper
          accessibilityLabel={`quantity of ${item.name}`}
          max={row.kind === "selectable" ? row.maxAdd : 0}
          min={0}
          onChange={onDraftChange}
          value={draftQuantity}
        />
      ) : selectable ? (
        <Pressable
          accessibilityElementsHidden
          hitSlop={8}
          importantForAccessibility="no"
          onPress={toggle}
          style={[
            styles.radio,
            {
              backgroundColor: checked ? theme.colors.accent : "transparent",
              borderColor: checked
                ? theme.colors.accent
                : theme.colors.strongBorder,
            },
          ]}
        >
          {checked ? (
            <Icon color={theme.colors.onAccent} name="checkmark" size="sm" />
          ) : null}
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  disabledRow: { opacity: 0.5 },
  empty: { paddingVertical: 20 },
  footer: { gap: 10 },
  menu: {
    maxWidth: 528,
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOffset: { height: 8, width: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    width: "100%",
  },
  menuWrap: {
    alignItems: "center",
    left: 16,
    position: "absolute",
    right: 16,
  },
  menuBackdrop: {
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  menuRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    minHeight: 60,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  menuRowBody: { flex: 1, gap: 2 },
  radio: {
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 1.5,
    height: 28,
    justifyContent: "center",
    width: 28,
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 60,
    paddingVertical: 10,
  },
  rowBody: { flex: 1, gap: 2 },
  rowIdentity: { flex: 1 },
  search: { marginBottom: 12 },
  summary: { gap: 2 },
  switcher: { gap: 2, paddingBottom: 10 },
  switcherLabel: { flexShrink: 1 },
  switcherTrigger: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
    minHeight: 28,
  },
});
