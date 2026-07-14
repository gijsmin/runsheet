import { Pressable, ScrollView, StyleSheet } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { Icon } from "@/ui/icon";
import { AppText } from "@/ui/text";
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

type ChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  removable?: boolean;
};

const Chip = ({ label, selected, onPress, removable = false }: ChipProps) => {
  const { theme } = useTheme();
  return (
    <Pressable
      accessibilityLabel={removable ? `Remove filter ${label}` : label}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: selected
            ? theme.colors.accentSubtle
            : theme.colors.subtleSurface,
          borderColor: selected ? theme.colors.accent : theme.colors.border,
          borderRadius: theme.radius.md,
        },
      ]}
    >
      <AppText
        color={selected ? "accentText" : "secondaryText"}
        variant="status"
      >
        {label}
      </AppText>
      {removable ? <Icon name="close" size="sm" /> : null}
    </Pressable>
  );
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
        <Chip
          key={option.value}
          label={option.label}
          onPress={() => setStatus(option.value)}
          selected={filter.status === option.value}
        />
      ))}
      {summary.map((chip) => (
        <Chip
          key={chip.key}
          label={chip.label}
          onPress={() =>
            onFilter(
              chip.key === "guestlist"
                ? { ...filter, guestlistId: null }
                : { ...filter, pendingSyncOnly: false },
            )
          }
          removable
          selected
        />
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  chip: {
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 4,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  content: { flexDirection: "row", gap: 8, paddingHorizontal: 16 },
});
