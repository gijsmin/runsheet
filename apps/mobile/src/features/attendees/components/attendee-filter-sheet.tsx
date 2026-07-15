import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { Icon } from "@/ui/icon";
import { ListRow } from "@/ui/list-row";
import { Section } from "@/ui/section";
import { RunsheetSheet } from "@/ui/sheet";
import {
  type AttendeeFilterModel,
  activeFilterCount,
  CHECK_IN_FILTER_OPTIONS,
  DEFAULT_ATTENDEE_FILTER,
  DELIVERY_FILTER_OPTIONS,
  type FilterOption,
  STATUS_FILTER_OPTIONS,
} from "../lib/attendee-filter-model";
import { GuestlistMarker } from "./guestlist-marker";

type GuestlistOption = { id: string; name: string; color: string | null };

type AttendeeFilterSheetProps = {
  visible: boolean;
  onClose: () => void;
  filter: AttendeeFilterModel;
  onApply: (filter: AttendeeFilterModel) => void;
  guestlists: readonly GuestlistOption[];
};

/** Radio group over one filter dimension; the checkmark is the selected state. */
const OptionGroup = <T,>({
  options,
  selected,
  onSelect,
}: {
  options: readonly FilterOption<T>[];
  selected: T;
  onSelect: (value: T) => void;
}) => {
  const { theme } = useTheme();
  return (
    <>
      {options.map((option, index) => (
        <ListRow
          accessibilityRole="radio"
          compact
          key={String(option.value)}
          onPress={() => onSelect(option.value)}
          right={
            option.value === selected ? (
              <Icon color={theme.colors.accentText} name="checkmark" />
            ) : undefined
          }
          selected={option.value === selected}
          separator={index < options.length - 1}
          title={option.label}
        />
      ))}
    </>
  );
};

/**
 * The one place attendee filters are set. Changes are staged: dismissing the
 * sheet leaves the list exactly as it was, so a half-made selection can't
 * quietly reshape the roster mid-shift.
 */
export const AttendeeFilterSheet = ({
  visible,
  onClose,
  filter,
  onApply,
  guestlists,
}: AttendeeFilterSheetProps) => {
  const { theme } = useTheme();
  const [draft, setDraft] = useState(filter);

  useEffect(() => {
    if (visible) setDraft(filter);
  }, [visible, filter]);

  const apply = (next: AttendeeFilterModel) => {
    onApply(next);
    onClose();
  };

  return (
    <RunsheetSheet
      footer={
        <View style={styles.footer}>
          <View style={styles.footerButton}>
            <Button
              disabled={activeFilterCount(draft) === 0}
              label="Clear"
              onPress={() => setDraft(DEFAULT_ATTENDEE_FILTER)}
              variant="ghost"
            />
          </View>
          <View style={styles.footerButton}>
            <Button label="Apply" onPress={() => apply(draft)} />
          </View>
        </View>
      }
      onClose={onClose}
      title="Filters"
      visible={visible}
    >
      <ScrollView keyboardShouldPersistTaps="handled">
        <View style={{ padding: theme.layout.screenInsetH }}>
          <Section compact title="Approval">
            <OptionGroup
              onSelect={(status) => setDraft({ ...draft, status })}
              options={STATUS_FILTER_OPTIONS}
              selected={draft.status}
            />
          </Section>

          <Section compact title="Check-in">
            <OptionGroup
              onSelect={(checkIn) => setDraft({ ...draft, checkIn })}
              options={CHECK_IN_FILTER_OPTIONS}
              selected={draft.checkIn}
            />
          </Section>

          {guestlists.length > 1 ? (
            <Section compact title="Guestlist">
              <ListRow
                accessibilityRole="radio"
                compact
                left={<Icon name="apps-outline" size="sm" />}
                onPress={() => setDraft({ ...draft, guestlistId: null })}
                right={
                  draft.guestlistId === null ? (
                    <Icon color={theme.colors.accentText} name="checkmark" />
                  ) : undefined
                }
                selected={draft.guestlistId === null}
                separator
                title="All guestlists"
              />
              {guestlists.map((guestlist, index) => {
                const selected = draft.guestlistId === guestlist.id;
                return (
                  <ListRow
                    accessibilityLabel={`${guestlist.name} guestlist`}
                    accessibilityRole="radio"
                    compact
                    key={guestlist.id}
                    left={
                      <GuestlistMarker
                        color={guestlist.color}
                        guestlistId={guestlist.id}
                      />
                    }
                    onPress={() =>
                      setDraft({ ...draft, guestlistId: guestlist.id })
                    }
                    right={
                      selected ? (
                        <Icon
                          color={theme.colors.accentText}
                          name="checkmark"
                        />
                      ) : undefined
                    }
                    selected={selected}
                    separator={index < guestlists.length - 1}
                    title={guestlist.name}
                  />
                );
              })}
            </Section>
          ) : null}

          <Section compact title="Online status">
            <OptionGroup
              onSelect={(delivery) => setDraft({ ...draft, delivery })}
              options={DELIVERY_FILTER_OPTIONS}
              selected={draft.delivery}
            />
          </Section>
        </View>
      </ScrollView>
    </RunsheetSheet>
  );
};

const styles = StyleSheet.create({
  footer: { flexDirection: "row", gap: 8 },
  footerButton: { flex: 1 },
});
