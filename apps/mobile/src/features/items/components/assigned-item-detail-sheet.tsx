import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { plural } from "@/copy/plural";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { Dialog } from "@/ui/dialog";
import { LabelValueRow } from "@/ui/label-value-row";
import { MotionPressable } from "@/ui/motion";
import { Section } from "@/ui/section";
import { RunsheetSheet } from "@/ui/sheet";
import { Stepper } from "@/ui/stepper";
import { AppText } from "@/ui/text";
import { assignedItemDetailModel } from "../lib/assigned-item-detail-model";
import type { ItemGroup } from "../lib/item-grouping";

type AssignedItemDetailSheetProps = {
  visible: boolean;
  /** The live group — re-derived by the parent so writes reflect instantly. */
  group: ItemGroup | null;
  dateLabel: string | null;
  canAssign: boolean;
  canApprove: boolean;
  canIssue: boolean;
  /** The catalog still offers the item — quantity increases stay possible. */
  inCatalog: boolean;
  onClose: () => void;
  onQuantityChange: (group: ItemGroup, next: number) => void;
  onIssuedChange: (group: ItemGroup, next: number) => void;
  onApprove: (group: ItemGroup) => void;
  onApproveAndIssue: (group: ItemGroup) => void;
  onDecline: (group: ItemGroup) => void;
  onRemove: (group: ItemGroup) => void;
};

/**
 * One assigned item, in full: quantity and issuing as steppers, approval when
 * units await review, and removal behind a confirm. Every control commits
 * immediately (local transaction + outbox), so there is no Save — the sheet is
 * a live view of the group it was opened for.
 */
export const AssignedItemDetailSheet = ({
  visible,
  group,
  dateLabel,
  canAssign,
  canApprove,
  canIssue,
  inCatalog,
  onClose,
  onQuantityChange,
  onIssuedChange,
  onApprove,
  onApproveAndIssue,
  onDecline,
  onRemove,
}: AssignedItemDetailSheetProps) => {
  const { theme } = useTheme();
  const [confirmingRemove, setConfirmingRemove] = useState(false);

  if (!group) return null;
  const model = assignedItemDetailModel(
    group,
    { canAssign, canApprove, canIssue },
    inCatalog,
  );
  // Steppers freeze into plain values while the destructive confirm is up —
  // the design's cue that Remove is about to act on exactly these numbers.
  const frozen = confirmingRemove;

  return (
    <>
      <RunsheetSheet
        headerAccessory={
          <MotionPressable
            accessibilityLabel="Done"
            accessibilityRole="button"
            hitSlop={8}
            onPress={onClose}
          >
            <AppText color="accentText" variant="bodyEmphasis">
              Done
            </AppText>
          </MotionPressable>
        }
        onClose={onClose}
        {...(dateLabel ? { subtitle: dateLabel } : {})}
        title={group.itemName}
        visible={visible}
      >
        <View style={{ paddingHorizontal: theme.layout.sheetInsetH }}>
          {model.approval.visible ? (
            <Section
              compact
              footer="This item must be approved before it can be issued."
              title="Approval"
            >
              <LabelValueRow
                label="Status"
                separator={model.approval.actionable}
                value="Awaiting approval"
                valueColor="pendingApproval"
              />
              {model.approval.actionable ? (
                <View style={styles.approvalActions}>
                  {model.approval.approveAndIssue ? (
                    <>
                      <Button
                        accessibilityLabel={`Approve and issue ${group.itemName}`}
                        label="Approve & issue"
                        onPress={() => onApproveAndIssue(group)}
                      />
                      <View style={styles.approvalRow}>
                        <Button
                          accessibilityLabel={`Approve ${group.itemName} without issuing`}
                          label="Approve only"
                          onPress={() => onApprove(group)}
                          size="sm"
                          variant="secondary"
                        />
                        <Button
                          accessibilityLabel={`Decline ${group.itemName}`}
                          label="Decline"
                          onPress={() => onDecline(group)}
                          size="sm"
                          variant="ghostDestructive"
                        />
                      </View>
                    </>
                  ) : (
                    <View style={styles.approvalRow}>
                      <Button
                        accessibilityLabel={`Approve ${group.itemName}`}
                        label="Approve"
                        onPress={() => onApprove(group)}
                        size="sm"
                        variant="secondary"
                      />
                      <Button
                        accessibilityLabel={`Decline ${group.itemName}`}
                        label="Decline"
                        onPress={() => onDecline(group)}
                        size="sm"
                        variant="ghostDestructive"
                      />
                    </View>
                  )}
                </View>
              ) : null}
            </Section>
          ) : null}

          <Section
            compact
            {...(model.assignmentCaption
              ? { footer: model.assignmentCaption }
              : {})}
            title="Assignment"
          >
            <View
              style={[
                styles.stepperRow,
                {
                  borderBottomColor: theme.colors.border,
                  borderBottomWidth: StyleSheet.hairlineWidth,
                },
              ]}
            >
              <AppText variant="body">Assigned quantity</AppText>
              {model.assigned.interactive && !frozen ? (
                <Stepper
                  accessibilityLabel={`assigned quantity of ${group.itemName}`}
                  max={model.assigned.max}
                  min={model.assigned.min}
                  onChange={(next) => onQuantityChange(group, next)}
                  value={model.assigned.value}
                />
              ) : (
                <AppText color="secondaryText" variant="body">
                  {`${model.assigned.value}`}
                </AppText>
              )}
            </View>
            <View style={styles.stepperRow}>
              <AppText variant="body">Issued</AppText>
              {model.issued.interactive && !frozen ? (
                <Stepper
                  accessibilityLabel={`issued ${group.itemName}`}
                  max={model.issued.max}
                  min={model.issued.min}
                  onChange={(next) => onIssuedChange(group, next)}
                  value={model.issued.value}
                />
              ) : (
                <AppText color="secondaryText" variant="body">
                  {`${model.issued.value} of ${model.assigned.value}`}
                </AppText>
              )}
            </View>
          </Section>

          {dateLabel ? (
            <Section compact title="Details">
              <LabelValueRow label="Event date" value={dateLabel} />
            </Section>
          ) : null}

          {model.remove.reason ? (
            <AppText
              color="secondaryText"
              style={styles.removeReason}
              variant="caption"
            >
              {model.remove.reason}
            </AppText>
          ) : null}
          <MotionPressable
            accessibilityLabel={`Remove ${group.itemName} assignment`}
            accessibilityRole="button"
            accessibilityState={{ disabled: !model.remove.enabled }}
            disabled={!model.remove.enabled}
            onPress={() => setConfirmingRemove(true)}
            style={({ pressed }) => [
              styles.remove,
              {
                backgroundColor: pressed
                  ? theme.colors.pressedRow
                  : theme.colors.surface,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <AppText
              color={model.remove.enabled ? "destructive" : "mutedText"}
              variant="body"
            >
              Remove assignment
            </AppText>
          </MotionPressable>

          {/* Inside the sheet's Modal on purpose: iOS presents one sibling
              Modal at a time, so a dialog outside would never appear while
              the sheet is up (same nesting the add-item date menu uses). */}
          <Dialog
            actions={[
              {
                label: "Cancel",
                onPress: () => setConfirmingRemove(false),
                variant: "secondary",
              },
              {
                label: "Remove",
                onPress: () => {
                  setConfirmingRemove(false);
                  onRemove(group);
                },
                variant: "destructive",
              },
            ]}
            message={`This removes the ${group.assigned} assigned ${plural(group.assigned, "unit", "units")} from this attendee. ${plural(group.assigned, "It", "They")} can be added again later.`}
            onDismiss={() => setConfirmingRemove(false)}
            title={`Remove "${group.itemName}"?`}
            visible={confirmingRemove}
          />
        </View>
      </RunsheetSheet>
    </>
  );
};

const styles = StyleSheet.create({
  approvalActions: { gap: 10, paddingBottom: 14, paddingTop: 4 },
  approvalRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  remove: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
    minHeight: 50,
  },
  removeReason: { marginBottom: 8, paddingHorizontal: 8 },
  stepperRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 56,
    paddingVertical: 8,
  },
});
