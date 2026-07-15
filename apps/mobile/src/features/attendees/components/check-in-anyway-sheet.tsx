import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { Icon } from "@/ui/icon";
import { ListRow } from "@/ui/list-row";
import { RunsheetSheet } from "@/ui/sheet";
import { AppText } from "@/ui/text";

type CheckInAnywaySheetProps = {
  visible: boolean;
  attendeeName: string;
  /** Event dates the attendee does NOT attend and isn't checked into. */
  dates: readonly { id: string; label: string }[];
  onClose: () => void;
  onConfirm: (eventDateId: string) => void;
};

/**
 * Check an approved attendee into a date they aren't on the list for — the
 * walk-up-on-the-wrong-day case the dashboard calls "Check in anyway". The
 * explicit warning copy carries the caution; the server accepts any same-event
 * date, so this is the ordinary check-in operation aimed at another date.
 */
export const CheckInAnywaySheet = ({
  visible,
  attendeeName,
  dates,
  onClose,
  onConfirm,
}: CheckInAnywaySheetProps) => {
  const { theme } = useTheme();
  const [pickedId, setPickedId] = useState<string | null>(null);

  useEffect(() => {
    if (visible) setPickedId(null);
  }, [visible]);

  const picked = dates.find((date) => date.id === pickedId) ?? null;

  return (
    <RunsheetSheet
      footer={
        <Button
          accessibilityLabel={
            picked
              ? `Check in anyway for ${picked.label}`
              : "Check in anyway"
          }
          disabled={picked === null}
          label="Check in anyway"
          onPress={() => {
            if (picked) onConfirm(picked.id);
          }}
        />
      }
      onClose={onClose}
      title="Check in for another date"
      visible={visible}
    >
      <View style={{ paddingHorizontal: theme.layout.screenInsetH }}>
        <AppText color="secondaryText" style={styles.warning} variant="caption">
          {attendeeName} isn’t on the list for these dates.
        </AppText>
      </View>
      {dates.map((date, index) => (
        <ListRow
          key={date.id}
          onPress={() => setPickedId(date.id)}
          right={
            date.id === pickedId ? (
              <Icon color={theme.colors.accent} name="checkmark" size="md" />
            ) : null
          }
          separator={index < dates.length - 1}
          title={date.label}
        />
      ))}
    </RunsheetSheet>
  );
};

const styles = StyleSheet.create({
  warning: { marginBottom: 8 },
});
