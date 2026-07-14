import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { RunsheetSheet } from "@/ui/sheet";
import { Stepper } from "@/ui/stepper";
import { AppText } from "@/ui/text";
import type { ItemGroup } from "../lib/item-grouping";

type ItemQuantitySheetProps = {
  visible: boolean;
  group: ItemGroup | null;
  onClose: () => void;
  onSubmit: (group: ItemGroup, quantity: number) => void;
};

const MAX_QUANTITY = 250;

/**
 * Adjust how many of an item an attendee has — including down to zero, which is
 * how an item is removed. The floor is the issued count: an issued item is on
 * someone's wrist, and no quantity edit takes it back.
 */
export const ItemQuantitySheet = ({
  visible,
  group,
  onClose,
  onSubmit,
}: ItemQuantitySheetProps) => {
  const { theme } = useTheme();
  const [quantity, setQuantity] = useState(group?.assigned ?? 1);

  useEffect(() => {
    if (visible && group) setQuantity(group.assigned);
  }, [visible, group]);

  if (!group) return null;

  const floor = group.issued;
  const removing = quantity < group.assigned;

  return (
    <RunsheetSheet
      footer={
        <Button
          disabled={quantity === group.assigned}
          label={quantity === 0 ? "Remove item" : "Save quantity"}
          onPress={() => onSubmit(group, quantity)}
          variant={quantity === 0 ? "destructive" : "primary"}
        />
      }
      onClose={onClose}
      title={group.itemName}
      visible={visible}
    >
      <View style={{ padding: theme.layout.screenInsetH }}>
        <View style={styles.row}>
          <AppText variant="listPrimary">Quantity</AppText>
          <Stepper
            accessibilityLabel={`quantity of ${group.itemName}`}
            max={MAX_QUANTITY}
            min={floor}
            onChange={setQuantity}
            value={quantity}
          />
        </View>

        <AppText color="secondaryText" style={styles.note} variant="caption">
          {floor > 0
            ? `${floor} already issued and can't be removed here. Undo the issue first.`
            : removing
              ? "Removing takes effect on this device now, and online when connected."
              : "Added items save on this device now, and online when connected."}
        </AppText>
      </View>
    </RunsheetSheet>
  );
};

const styles = StyleSheet.create({
  note: { marginTop: 16 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
});
