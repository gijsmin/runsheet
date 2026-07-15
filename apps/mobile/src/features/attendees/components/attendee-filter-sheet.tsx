import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { plural } from "@/copy/plural";
import { getDb } from "@/db/client";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { Icon } from "@/ui/icon";
import { ListRow } from "@/ui/list-row";
import { MotionPressable } from "@/ui/motion";
import { Section } from "@/ui/section";
import { SegmentedControl } from "@/ui/segmented-control";
import { RunsheetSheet } from "@/ui/sheet";
import { AppSwitch } from "@/ui/switch";
import { AppText } from "@/ui/text";
import { buildListFilter } from "../hooks/use-attendees-list";
import {
  APPROVAL_FILTER_OPTIONS,
  type AttendeeFilterModel,
  activeFilterCount,
  CHECK_IN_FILTER_OPTIONS,
  DEFAULT_ATTENDEE_FILTER,
} from "../lib/attendee-filter-model";
import { countAttendees } from "../repositories/attendee-repository";
import { GuestlistMarker } from "./guestlist-marker";

type GuestlistOption = { id: string; name: string; color: string | null };

type AttendeeFilterSheetProps = {
  visible: boolean;
  onClose: () => void;
  filter: AttendeeFilterModel;
  onApply: (filter: AttendeeFilterModel) => void;
  guestlists: readonly GuestlistOption[];
  /** Context the staged draft is counted against. */
  workspaceId: string | null;
  eventId: string | null;
  selectedDateId: string | null;
  search: string;
};

const toggleGuestlist = (
  ids: readonly string[],
  guestlistId: string,
): readonly string[] =>
  ids.includes(guestlistId)
    ? ids.filter((id) => id !== guestlistId)
    : [...ids, guestlistId];

/**
 * The one place attendee filters are set. Changes are staged: dismissing the
 * sheet leaves the list exactly as it was; the CTA reports live how many
 * attendees the staged draft matches.
 */
export const AttendeeFilterSheet = ({
  visible,
  onClose,
  filter,
  onApply,
  guestlists,
  workspaceId,
  eventId,
  selectedDateId,
  search,
}: AttendeeFilterSheetProps) => {
  const { theme } = useTheme();
  const [draft, setDraft] = useState(filter);

  useEffect(() => {
    if (visible) setDraft(filter);
  }, [visible, filter]);

  // Synchronous render-time count: the sheet re-renders on every staged tap,
  // which is exactly when the CTA's number must change. (useLocalQuery's
  // effect-driven refresh added a frame of staleness for no benefit here.)
  let count: number | null = null;
  if (visible && workspaceId && eventId) {
    try {
      count = countAttendees(
        getDb(),
        buildListFilter({
          workspaceId,
          eventId,
          selectedDateId,
          search,
          filter: draft,
        }),
      );
    } catch {
      count = null;
    }
  }

  const apply = () => {
    onApply(draft);
    onClose();
  };

  return (
    <RunsheetSheet
      footer={
        <Button
          label={
            count === null
              ? "Show attendees"
              : `Show ${count} ${plural(count, "attendee", "attendees")}`
          }
          onPress={apply}
        />
      }
      headerAccessory={
        <MotionPressable
          accessibilityLabel="Reset filters"
          accessibilityRole="button"
          accessibilityState={{ disabled: activeFilterCount(draft) === 0 }}
          disabled={activeFilterCount(draft) === 0}
          hitSlop={8}
          onPress={() => setDraft(DEFAULT_ATTENDEE_FILTER)}
          style={activeFilterCount(draft) === 0 && styles.disabledAction}
        >
          <AppText color="accentText" variant="body">
            Reset
          </AppText>
        </MotionPressable>
      }
      onClose={onClose}
      title="Filters"
      visible={visible}
    >
      <ScrollView keyboardShouldPersistTaps="handled">
        <View style={{ paddingHorizontal: theme.layout.sheetInsetH }}>
          {guestlists.length > 1 ? (
            <Section compact title="Guestlist">
              {guestlists.map((guestlist, index) => {
                const selected = draft.guestlistIds.includes(guestlist.id);
                return (
                  <ListRow
                    accessibilityLabel={`${guestlist.name} guestlist`}
                    accessibilityRole="checkbox"
                    key={guestlist.id}
                    left={
                      <GuestlistMarker
                        color={guestlist.color}
                        guestlistId={guestlist.id}
                      />
                    }
                    onPress={() =>
                      setDraft({
                        ...draft,
                        guestlistIds: toggleGuestlist(
                          draft.guestlistIds,
                          guestlist.id,
                        ),
                      })
                    }
                    plainTitle
                    right={
                      selected ? (
                        <Icon
                          color={theme.colors.accentText}
                          name="checkmark"
                        />
                      ) : undefined
                    }
                    separator={index < guestlists.length - 1}
                    title={guestlist.name}
                  />
                );
              })}
            </Section>
          ) : null}

          <Section compact title="Approval">
            <SegmentedControl
              accessibilityLabel="Approval filter"
              onChange={(approval) => setDraft({ ...draft, approval })}
              options={APPROVAL_FILTER_OPTIONS}
              value={draft.approval}
            />
          </Section>

          <Section compact title="Check-in">
            <SegmentedControl
              accessibilityLabel="Check-in filter"
              onChange={(checkIn) => setDraft({ ...draft, checkIn })}
              options={CHECK_IN_FILTER_OPTIONS}
              value={draft.checkIn}
            />
          </Section>

          <View
            style={[styles.toggleRow, { borderTopColor: theme.colors.border }]}
          >
            <AppText variant="body">Needs attention</AppText>
            <AppSwitch
              accessibilityLabel="Only show attendees that need attention"
              onValueChange={(needsAttention) =>
                setDraft({ ...draft, needsAttention })
              }
              value={draft.needsAttention}
            />
          </View>
        </View>
      </ScrollView>
    </RunsheetSheet>
  );
};

const styles = StyleSheet.create({
  disabledAction: { opacity: 0.4 },
  toggleRow: {
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 14,
  },
});
