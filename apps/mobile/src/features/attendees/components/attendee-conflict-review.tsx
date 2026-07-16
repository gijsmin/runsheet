import { StyleSheet, View } from "react-native";
import { getDb } from "@/db/client";
import type { SyncConflictRow } from "@/sync/conflict-repository";
import {
  type OutboxActionScope,
  useAfterOutboxChange,
} from "@/sync/use-after-outbox-change";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { Icon } from "@/ui/icon";
import { MotionPressable } from "@/ui/motion";
import { Section } from "@/ui/section";
import { RunsheetSheet } from "@/ui/sheet";
import { AppText } from "@/ui/text";
import type { ConflictFieldPresentation } from "../lib/attendee-conflict-presentation";
import {
  resolveConflictKeepLocal,
  resolveConflictTakeServer,
} from "../repositories/attendee-conflict-actions";

/** Flagged custom-field ids for the read rows, from the same conflict record. */
export const conflictFlaggedFieldIds = (
  presentations: readonly ConflictFieldPresentation[],
): ReadonlySet<string> =>
  new Set(
    presentations.flatMap((presentation) =>
      presentation.anchor.kind === "customField"
        ? [presentation.anchor.customFieldId]
        : [],
    ),
  );

/** Conflicted fields with no read row to carry the inline flag. */
export const unanchoredConflictFields = (
  presentations: readonly ConflictFieldPresentation[],
): readonly ConflictFieldPresentation[] =>
  presentations.filter(
    (presentation) =>
      presentation.anchor.kind !== "customField" &&
      presentation.anchor.kind !== "email",
  );

type AttendeeConflictBannerProps = {
  fields: readonly ConflictFieldPresentation[];
  onReview: () => void;
};

/**
 * Compact entry for conflicted fields that have no detail row to flag —
 * name, guestlist, and event dates live in the identity header.
 */
export const AttendeeConflictBanner = ({
  fields,
  onReview,
}: AttendeeConflictBannerProps) => {
  const { theme } = useTheme();
  const first = fields[0];
  if (!first) return null;
  const line =
    fields.length === 1
      ? `${first.label} changed on another device`
      : "Some details changed on another device";
  return (
    <MotionPressable
      accessibilityLabel={`${line}. Review`}
      accessibilityRole="button"
      onPress={onReview}
      style={[
        styles.banner,
        { backgroundColor: theme.colors.pendingApprovalSubtle },
      ]}
    >
      <Icon
        color={theme.colors.pendingApproval}
        name="warning-outline"
        size="sm"
      />
      <AppText
        numberOfLines={1}
        style={[styles.bannerText, { color: theme.colors.pendingApproval }]}
        variant="secondaryBody"
      >
        {line}
      </AppText>
      <AppText color="accentText" variant="bodyEmphasis">
        Review
      </AppText>
    </MotionPressable>
  );
};

type AttendeeConflictReviewProps = {
  visible: boolean;
  onClose: () => void;
  conflict: SyncConflictRow | null;
  presentations: readonly ConflictFieldPresentation[];
  syncScope: OutboxActionScope;
};

/**
 * The "Resolve" sheet: for each conflicted field, the online value above the
 * one saved on this device, then one decision. Resolution applies to the whole
 * conflict record — Use online value → take-server; Keep my change →
 * keep-local and resend. Deleted-elsewhere and failed-operation cases stay on
 * the Needs-attention card.
 */
export const AttendeeConflictReview = ({
  visible,
  onClose,
  conflict,
  presentations,
  syncScope,
}: AttendeeConflictReviewProps) => {
  const { theme } = useTheme();
  const { afterOutboxChange, isCurrentScope } = useAfterOutboxChange(
    syncScope,
    "retry",
  );

  if (!conflict || presentations.length === 0) return null;

  const resolve = (action: "useOnline" | "keepMine") => {
    if (!isCurrentScope) return;
    onClose();
    if (action === "useOnline") {
      resolveConflictTakeServer(getDb(), conflict);
      afterOutboxChange();
    } else {
      resolveConflictKeepLocal(getDb(), conflict);
      afterOutboxChange(true);
    }
  };

  const single = presentations.length === 1;
  const title = single
    ? `Resolve “${presentations[0]?.label ?? "change"}”`
    : "Resolve changes";

  return (
    <RunsheetSheet
      footer={
        <View style={styles.actions}>
          <Button
            accessibilityLabel="Use the online value"
            label="Use online value"
            onPress={() => resolve("useOnline")}
          />
          <Button
            accessibilityLabel="Keep the change saved on this device"
            label="Keep my change"
            onPress={() => resolve("keepMine")}
            variant="secondary"
          />
        </View>
      }
      headerAccessory={
        <MotionPressable
          accessibilityLabel="Cancel"
          accessibilityRole="button"
          hitSlop={8}
          onPress={onClose}
        >
          <AppText color="accentText" variant="body">
            Cancel
          </AppText>
        </MotionPressable>
      }
      onClose={onClose}
      title={title}
      visible={visible}
    >
      <View style={styles.sheetBody}>
        <AppText color="secondaryText" variant="secondaryBody">
          {single
            ? "This field changed on another device. Choose which value to keep."
            : "These fields changed on another device. Choose which values to keep."}
        </AppText>

        {presentations.map((presentation) => (
          <Section
            compact
            key={presentation.field}
            {...(single ? {} : { title: presentation.label })}
          >
            <View style={styles.valueBlock}>
              <AppText color="mutedText" variant="caption">
                Online value
              </AppText>
              <AppText variant="body">{presentation.serverValue}</AppText>
            </View>
            <View
              style={[
                styles.valueBlock,
                {
                  borderTopColor: theme.colors.border,
                  borderTopWidth: StyleSheet.hairlineWidth,
                },
              ]}
            >
              <AppText color="mutedText" variant="caption">
                On this device
              </AppText>
              <AppText variant="body">{presentation.localValue}</AppText>
            </View>
          </Section>
        ))}
      </View>
    </RunsheetSheet>
  );
};

const styles = StyleSheet.create({
  actions: { gap: 10 },
  banner: {
    alignItems: "center",
    borderRadius: 10,
    flexDirection: "row",
    gap: 8,
    marginBottom: 20,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  bannerText: { flex: 1 },
  sheetBody: { gap: 14, paddingBottom: 8, paddingHorizontal: 16 },
  valueBlock: { gap: 3, paddingVertical: 12 },
});
