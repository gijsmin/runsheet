import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { getDb } from "@/db/client";
import { parseConflictRecord } from "@/sync/conflict-repository";
import {
  type OutboxActionScope,
  useAfterOutboxChange,
} from "@/sync/use-after-outbox-change";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { Icon } from "@/ui/icon";
import { MotionPressable } from "@/ui/motion";
import { RunsheetSheet } from "@/ui/sheet";
import { AppText } from "@/ui/text";
import { useAttendeeSyncIssues } from "../hooks/use-attendee-sync-issues";
import type {
  ConflictContext,
  ConflictFieldPresentation,
} from "../lib/attendee-conflict-presentation";
import { conflictFieldPresentations } from "../lib/attendee-conflict-presentation";
import {
  resolveConflictKeepLocal,
  resolveConflictTakeServer,
} from "../repositories/attendee-conflict-actions";

type AttendeeConflictReviewProps = {
  localId: string;
  syncScope: OutboxActionScope;
  context: ConflictContext;
};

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

/**
 * Field-level changed-elsewhere review: an inline banner on the detail screen
 * and the "Resolve change" sheet showing the online value beside the one saved
 * on this device. Resolution applies to the whole conflict record — Use online
 * value → take-server; Keep my change → keep-local and resend. Deleted-elsewhere
 * and failed-operation cases stay on the Needs-attention card.
 */
export const AttendeeConflictReview = ({
  localId,
  syncScope,
  context,
}: AttendeeConflictReviewProps) => {
  const { theme } = useTheme();
  const { conflict } = useAttendeeSyncIssues(localId, syncScope);
  const { afterOutboxChange, isCurrentScope } = useAfterOutboxChange(
    syncScope,
    "retry",
  );
  const [open, setOpen] = useState(false);

  const parsed = conflict ? parseConflictRecord(conflict) : null;
  const presentations = parsed
    ? conflictFieldPresentations(parsed, context)
    : [];
  if (!conflict || presentations.length === 0) return null;

  const resolve = (action: "useOnline" | "keepMine") => {
    if (!isCurrentScope) return;
    setOpen(false);
    if (action === "useOnline") {
      resolveConflictTakeServer(getDb(), conflict);
      afterOutboxChange();
    } else {
      resolveConflictKeepLocal(getDb(), conflict);
      afterOutboxChange(true);
    }
  };

  const single = presentations.length === 1;
  const title = single ? "Resolve change" : "Resolve changes";
  const bodyLine = single
    ? `${presentations[0]?.label ?? "A detail"} was changed on another device.`
    : "These details were changed on another device.";

  return (
    <>
      <MotionPressable
        accessibilityLabel={`${bodyLine} Review`}
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={[
          styles.banner,
          { backgroundColor: theme.colors.conflictSubtle },
        ]}
      >
        <Icon color={theme.colors.conflict} name="warning-outline" size="sm" />
        <AppText
          numberOfLines={1}
          style={[styles.bannerText, { color: theme.colors.conflict }]}
          variant="secondaryBody"
        >
          Changed on another device
        </AppText>
        <AppText
          style={{ color: theme.colors.conflict }}
          variant="bodyEmphasis"
        >
          Review
        </AppText>
      </MotionPressable>

      <RunsheetSheet
        onClose={() => setOpen(false)}
        title={title}
        visible={open}
      >
        <View style={styles.sheetBody}>
          <AppText color="secondaryText" variant="secondaryBody">
            {bodyLine}
          </AppText>

          {presentations.map((presentation) => (
            <View key={presentation.field} style={styles.pair}>
              <View
                style={[
                  styles.valueCard,
                  { backgroundColor: theme.colors.accentSubtle },
                ]}
              >
                <View style={styles.valueHeader}>
                  <AppText color="accentText" variant="bodyEmphasis">
                    {single ? "Online value" : `Online · ${presentation.label}`}
                  </AppText>
                  <AppText
                    color="accentText"
                    style={styles.recommended}
                    variant="caption"
                  >
                    RECOMMENDED
                  </AppText>
                </View>
                <AppText style={styles.valueText} variant="body">
                  {presentation.serverValue}
                </AppText>
              </View>
              <View
                style={[
                  styles.valueCard,
                  { backgroundColor: theme.colors.subtleSurface },
                ]}
              >
                <AppText color="secondaryText" variant="bodyEmphasis">
                  Saved on this device
                </AppText>
                <AppText style={styles.valueText} variant="body">
                  {presentation.localValue}
                </AppText>
              </View>
            </View>
          ))}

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
            <AppText
              color="secondaryText"
              style={styles.caption}
              variant="caption"
            >
              Your value will replace the online value.
            </AppText>
            <Button
              label="Cancel"
              onPress={() => setOpen(false)}
              variant="ghost"
            />
          </View>
        </View>
      </RunsheetSheet>
    </>
  );
};

const styles = StyleSheet.create({
  actions: { gap: 10, marginTop: 4 },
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
  caption: { textAlign: "center" },
  pair: { gap: 10 },
  recommended: { letterSpacing: 0.6 },
  sheetBody: { gap: 14, paddingBottom: 8, paddingHorizontal: 16 },
  valueCard: { borderRadius: 12, gap: 4, padding: 14 },
  valueHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  valueText: {},
});
