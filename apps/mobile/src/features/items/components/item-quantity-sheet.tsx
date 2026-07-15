import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { RunsheetSheet } from "@/ui/sheet";
import { Stepper } from "@/ui/stepper";
import { AppText } from "@/ui/text";
import { type ItemGroup, quantityFloor } from "../lib/item-grouping";

type ItemQuantitySheetProps = {
  visible: boolean;
  group: ItemGroup | null;
  /** Reducing approved units revokes them — an `item.approve` action. */
  canApprove: boolean;
  /** Adding fresh units assigns them — an `item.assign` action. */
  canAssign: boolean;
  onClose: () => void;
  onSubmit: (group: ItemGroup, quantity: number) => void;
};

const MAX_QUANTITY = 250;

/**
 * Adjust how many of an item an attendee has — including down to zero, which is
 * how an item is removed. The floor is `quantityFloor`: issued units are on
 * someone's wrist, and approved units only come back via revoke, which needs
 * `item.approve`. Without `item.assign` the ceiling is what reactivation alone
 * can reach — no fresh units get created.
 */
export const ItemQuantitySheet = ({
  visible,
  group,
  canApprove,
  canAssign,
  onClose,
  onSubmit,
}: ItemQuantitySheetProps) => {
  const { theme } = useTheme();
  const [quantity, setQuantity] = useState(group?.assigned ?? 1);

  useEffect(() => {
    if (visible && group) setQuantity(group.assigned);
  }, [visible, group]);

  if (!group) return null;

  const floor = quantityFloor(group, canApprove);
  const ceiling = canAssign
    ? MAX_QUANTITY
    : group.assigned + (canApprove ? group.reactivatableIds.length : 0);
  const lockedApproved = floor - group.issued;
  const removing = quantity < group.assigned;

  const note =
    group.issued > 0 || lockedApproved > 0
      ? [
          group.issued > 0
            ? `${group.issued} already issued and can't be removed here. Undo the issue first.`
            : null,
          lockedApproved > 0
            ? `${lockedApproved} approved can only be reduced by someone who can approve items.`
            : null,
        ]
          .filter(Boolean)
          .join(" ")
      : removing
        ? "Removing takes effect on this device now, and online when connected."
        : "Added items save on this device now, and online when connected.";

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
            max={ceiling}
            min={floor}
            onChange={setQuantity}
            value={quantity}
          />
        </View>

        <AppText color="secondaryText" style={styles.note} variant="caption">
          {note}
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
