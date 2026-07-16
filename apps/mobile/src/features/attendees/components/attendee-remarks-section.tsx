import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { isConnected, useSyncStatus } from "@/sync/sync-status-store";
import type { OutboxActionScope } from "@/sync/use-after-outbox-change";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { DeliveryStatus } from "@/ui/delivery-status";
import { Icon } from "@/ui/icon";
import { ListRow } from "@/ui/list-row";
import { MotionPressable } from "@/ui/motion";
import { Section } from "@/ui/section";
import { RunsheetSheet } from "@/ui/sheet";
import { AppText } from "@/ui/text";
import { TextField } from "@/ui/text-field";
import {
  useAttendeeRemarks,
  useRemarkActions,
} from "../hooks/use-attendee-remarks";
import { formatEventDate } from "../lib/format-event-date";
import type { RemarkRowModel } from "../repositories/attendee-remark-repository";

type AttendeeRemarksSectionProps = {
  attendeeLocalId: string;
  timezone: string;
  permissions: readonly string[];
  syncScope: OutboxActionScope;
};

const REMARK_MAX_LENGTH = 4000;

/**
 * Team remarks — internal notes surfaced at the door. Composing and editing
 * are immediate local saves; a remark whose compose hasn't been acknowledged
 * shows the offline cloud while delivery is blocked, like every other write.
 */
export const AttendeeRemarksSection = ({
  attendeeLocalId,
  timezone,
  permissions,
  syncScope,
}: AttendeeRemarksSectionProps) => {
  const { theme } = useTheme();
  const connected = isConnected(useSyncStatus());
  const remarks = useAttendeeRemarks(attendeeLocalId, syncScope);
  const actions = useRemarkActions({ localId: attendeeLocalId, syncScope });
  const canManage = permissions.includes("attendee.remarks.manage");
  const [editing, setEditing] = useState<{
    remark: RemarkRowModel | null;
  } | null>(null);

  // Nothing to read and nothing to write: no section at all.
  if (remarks.length === 0 && !canManage) return null;

  const meta = (remark: RemarkRowModel): string =>
    [
      remark.createdByName,
      remark.createdByTitle,
      formatEventDate(remark.createdAt, timezone, {
        month: "short",
        day: "numeric",
      }),
      formatEventDate(remark.createdAt, timezone, {
        hour: "2-digit",
        hourCycle: "h23",
        minute: "2-digit",
      }),
    ]
      .filter((part): part is string => part !== null && part.length > 0)
      .join(" · ");

  return (
    <>
      <Section
        title="Remarks"
        {...(canManage && remarks.length > 0
          ? {
              action: (
                <Button
                  accessibilityLabel="Add a remark"
                  label="Add"
                  onPress={() => setEditing({ remark: null })}
                  variant="ghost"
                />
              ),
            }
          : {})}
      >
        {remarks.length === 0 ? (
          <ListRow
            accent
            accessibilityLabel="Add remark"
            left={<Icon color={theme.colors.accentText} name="add" />}
            onPress={() => setEditing({ remark: null })}
            right={
              <Icon
                color={theme.colors.mutedText}
                name="chevron-forward"
                size="sm"
              />
            }
            subtitle="Add an operational note for event staff"
            title="Add remark"
          />
        ) : (
          remarks.map((remark, index) => (
            <MotionPressable
              accessibilityHint={canManage ? "Edit this remark" : undefined}
              accessibilityLabel={`Remark: ${remark.body}`}
              disabled={!canManage}
              key={remark.id}
              onPress={() => setEditing({ remark })}
              pressedScale={0.995}
              {...(canManage ? { accessibilityRole: "button" as const } : {})}
              style={({ pressed }) => [
                styles.row,
                index < remarks.length - 1 && {
                  borderBottomColor: theme.colors.border,
                  borderBottomWidth: StyleSheet.hairlineWidth,
                },
                pressed && { backgroundColor: theme.colors.pressedRow },
              ]}
            >
              <View style={styles.meta}>
                {meta(remark).length > 0 ? (
                  <AppText color="secondaryText" variant="listSecondary">
                    {meta(remark)}
                  </AppText>
                ) : null}
                {remark.pendingOp !== null && !connected ? (
                  <DeliveryStatus state="offlinePending" />
                ) : null}
              </View>
              <AppText style={styles.remarkBody} variant="body">
                {remark.body}
              </AppText>
            </MotionPressable>
          ))
        )}
      </Section>

      <RemarkComposeSheet
        onClose={() => setEditing(null)}
        onSubmit={(body) => {
          const target = editing?.remark ?? null;
          if (target) actions.update(target.id, body);
          else actions.create(body);
          setEditing(null);
        }}
        remark={editing?.remark ?? null}
        visible={editing !== null}
      />
    </>
  );
};

type RemarkComposeSheetProps = {
  visible: boolean;
  /** Null composes a new remark; a row edits that remark's body. */
  remark: RemarkRowModel | null;
  onClose: () => void;
  onSubmit: (body: string) => void;
};

const RemarkComposeSheet = ({
  visible,
  remark,
  onClose,
  onSubmit,
}: RemarkComposeSheetProps) => {
  const { theme } = useTheme();
  const [body, setBody] = useState("");

  useEffect(() => {
    if (visible) setBody(remark?.body ?? "");
  }, [visible, remark]);

  const trimmed = body.trim();
  return (
    <RunsheetSheet
      footer={
        <Button
          disabled={trimmed.length === 0 || trimmed.length > REMARK_MAX_LENGTH}
          label={remark ? "Save remark" : "Add remark"}
          onPress={() => onSubmit(trimmed)}
        />
      }
      onClose={onClose}
      title={remark ? "Edit remark" : "Add remark"}
      visible={visible}
    >
      <View style={{ padding: theme.layout.screenInsetH }}>
        <TextField
          accessibilityLabel="Remark"
          autoFocus
          multiline
          onChangeText={setBody}
          placeholder="Visible to the event team only"
          value={body}
        />
      </View>
    </RunsheetSheet>
  );
};

const styles = StyleSheet.create({
  meta: { alignItems: "center", flexDirection: "row", gap: 8 },
  remarkBody: { marginTop: 4 },
  row: { paddingVertical: 10 },
});
