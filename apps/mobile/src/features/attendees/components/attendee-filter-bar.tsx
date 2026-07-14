import { ScrollView, StyleSheet } from "react-native";
import { Icon } from "@/ui/icon";
import { SelectableChip } from "@/ui/selectable-chip";
import {
  type AttendeeFilterModel,
  activeFilterChips,
} from "../lib/attendee-filter-model";
import {
  STATUS_FILTERS,
  type StatusFilterValue,
} from "../lib/attendee-presentation";

type GuestlistOption = { id: string; name: string };

type AttendeeFilterBarProps = {
  filter: AttendeeFilterModel;
  onFilter: (filter: AttendeeFilterModel) => void;
  guestlists: readonly GuestlistOption[];
};

/** Status chip rail plus removable summary chips for the sheet filters. */
export const AttendeeFilterBar = ({
  filter,
  onFilter,
  guestlists,
}: AttendeeFilterBarProps) => {
  const summary = activeFilterChips(filter, guestlists);

  const setStatus = (status: StatusFilterValue) =>
    onFilter({ ...filter, status });

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      horizontal
      keyboardShouldPersistTaps="handled"
      showsHorizontalScrollIndicator={false}
    >
      {STATUS_FILTERS.map((option) => (
        <SelectableChip
          key={option.value}
          label={option.label}
          onPress={() => setStatus(option.value)}
          selected={filter.status === option.value}
        />
      ))}
      {summary.map((chip) => (
        <SelectableChip
          accessibilityLabel={`Remove filter ${chip.label}`}
          key={chip.key}
          label={chip.label}
          onPress={() =>
            onFilter(
              chip.key === "guestlist"
                ? { ...filter, guestlistId: null }
                : { ...filter, pendingSyncOnly: false },
            )
          }
          selected
          trailing={<Icon name="close" size="sm" />}
        />
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: { flexDirection: "row", gap: 8, paddingHorizontal: 16 },
});
