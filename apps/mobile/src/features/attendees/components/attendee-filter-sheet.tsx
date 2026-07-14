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
} from "../lib/attendee-filter-model";

type GuestlistOption = { id: string; name: string };

type AttendeeFilterSheetProps = {
  visible: boolean;
  onClose: () => void;
  filter: AttendeeFilterModel;
  onChange: (filter: AttendeeFilterModel) => void;
  guestlists: readonly GuestlistOption[];
};

/** Bottom sheet for the filters that don't fit the chip rail: guestlist, sync. */
export const AttendeeFilterSheet = ({
  visible,
  onClose,
  filter,
  onChange,
  guestlists,
}: AttendeeFilterSheetProps) => {
  const { theme } = useTheme();
  const guestlistRows: GuestlistOption[] = [
    { id: "", name: "All guestlists" },
    ...guestlists,
  ];

  return (
    <RunsheetSheet
      footer={
        <View style={styles.footer}>
          <View style={styles.footerButton}>
            <Button
              disabled={activeFilterCount(filter) === 0}
              label="Clear all"
              onPress={() =>
                onChange({
                  ...filter,
                  guestlistId: null,
                  pendingSyncOnly: false,
                })
              }
              variant="ghost"
            />
          </View>
          <View style={styles.footerButton}>
            <Button label="Done" onPress={onClose} />
          </View>
        </View>
      }
      onClose={onClose}
      title="Filters"
      visible={visible}
    >
      <ScrollView keyboardShouldPersistTaps="handled">
        <View style={{ padding: theme.layout.screenInsetH }}>
          {guestlists.length > 1 ? (
            <Section title="Guestlist">
              {guestlistRows.map((option, index) => {
                const selected = (filter.guestlistId ?? "") === option.id;
                return (
                  <ListRow
                    accessibilityRole="radio"
                    key={option.id || "all"}
                    onPress={() =>
                      onChange({ ...filter, guestlistId: option.id || null })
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
                    separator={index < guestlistRows.length - 1}
                    title={option.name}
                  />
                );
              })}
            </Section>
          ) : null}
          <Section title="Sync">
            <ListRow
              accessibilityRole="checkbox"
              onPress={() =>
                onChange({
                  ...filter,
                  pendingSyncOnly: !filter.pendingSyncOnly,
                })
              }
              right={
                filter.pendingSyncOnly ? (
                  <Icon color={theme.colors.accentText} name="checkmark" />
                ) : undefined
              }
              selected={filter.pendingSyncOnly}
              subtitle="Only attendees with unsaved or failed changes"
              title="Needs sync"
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
