import { ScrollView, StyleSheet, Text } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { MotionPressable } from "@/ui/motion";
import {
  STATUS_FILTERS,
  type StatusFilterValue,
} from "../lib/attendee-presentation";

type GuestlistOption = { id: string; name: string };

type AttendeeFilterBarProps = {
  statusFilter: StatusFilterValue;
  onStatusFilter: (value: StatusFilterValue) => void;
  guestlists: readonly GuestlistOption[];
  guestlistFilter: string | null;
  onGuestlistFilter: (value: string | null) => void;
};

type ChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

const Chip = ({ label, selected, onPress }: ChipProps) => {
  const { theme } = useTheme();
  return (
    <MotionPressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      pressedScale={0.96}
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
      <Text
        style={{
          color: selected
            ? theme.colors.accentText
            : theme.colors.secondaryText,
          fontSize: theme.fontSize.caption,
          fontWeight: selected ? "600" : "400",
        }}
      >
        {label}
      </Text>
    </MotionPressable>
  );
};

/** Horizontal filter chips: status/check-in state plus guestlists when useful. */
export const AttendeeFilterBar = ({
  statusFilter,
  onStatusFilter,
  guestlists,
  guestlistFilter,
  onGuestlistFilter,
}: AttendeeFilterBarProps) => {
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
          onPress={() => onStatusFilter(option.value)}
          selected={statusFilter === option.value}
        />
      ))}
      {guestlists.length > 1
        ? guestlists.map((guestlist) => (
            <Chip
              key={guestlist.id}
              label={guestlist.name}
              onPress={() =>
                onGuestlistFilter(
                  guestlistFilter === guestlist.id ? null : guestlist.id,
                )
              }
              selected={guestlistFilter === guestlist.id}
            />
          ))
        : null}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  chip: {
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  content: { flexDirection: "row", gap: 8, paddingHorizontal: 16 },
});
