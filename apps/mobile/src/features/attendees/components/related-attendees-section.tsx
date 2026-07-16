import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import type { OutboxActionScope } from "@/sync/use-after-outbox-change";
import { useTheme } from "@/theme/theme-provider";
import { SectionEmptyRow } from "@/ui/empty-state";
import { Icon } from "@/ui/icon";
import { ListRow } from "@/ui/list-row";
import { Section } from "@/ui/section";
import { Status } from "@/ui/status";
import type { EventDateRow } from "../hooks/use-attendee-detail";
import { useRelatedAttendees } from "../hooks/use-attendee-remarks";
import { formatEventDate } from "../lib/format-event-date";
import { relationTypeLabel } from "../lib/relation-type-label";
import type { RelatedAttendeeRowModel } from "../repositories/attendee-remark-repository";
import { GuestlistMarker } from "./guestlist-marker";

type RelatedAttendeesSectionProps = {
  attendeeLocalId: string;
  syncScope: OutboxActionScope;
  dates: readonly EventDateRow[];
  timezone: string;
};

/**
 * Operational relationships (plus-one, driver, group lead …). Tapping a row
 * pushes that attendee's own detail, so the operator can hop through a party
 * and return with the back gesture. Counterparts the device hasn't synced
 * simply don't appear; with none at all the section keeps a read-only empty
 * row (mobile has no relation editing, so there is no Add action).
 */
export const RelatedAttendeesSection = ({
  attendeeLocalId,
  syncScope,
  dates,
  timezone,
}: RelatedAttendeesSectionProps) => {
  const { theme } = useTheme();
  const router = useRouter();
  const related = useRelatedAttendees(attendeeLocalId, syncScope);
  if (related.length === 0) {
    return (
      <Section title="Related">
        <SectionEmptyRow label="No related attendees" />
      </Section>
    );
  }

  const subtitle = (row: RelatedAttendeeRowModel): string =>
    [row.displayId, row.guestlistName, relationTypeLabel(row.relationType)]
      .filter((part): part is string => part !== null && part.length > 0)
      .join(" · ");

  // Mobile has no active operational date, so a multi-date event says WHICH
  // date the counterpart is in on — "Checked in" alone would be ambiguous.
  const checkedInLabel = (row: RelatedAttendeeRowModel): string => {
    if (dates.length <= 1 || row.checkedInDateIds.length === 0) {
      return "Checked in";
    }
    if (row.checkedInDateIds.length > 1) {
      return `Checked in · ${row.checkedInDateIds.length} dates`;
    }
    const date = dates.find(
      (candidate) => candidate.id === row.checkedInDateIds[0],
    );
    return date
      ? `Checked in · ${date.name ?? formatEventDate(date.startsAt, timezone)}`
      : "Checked in";
  };

  const statusChip = (row: RelatedAttendeeRowModel) => {
    if (row.status === "DECLINED")
      return <Status kind="destructive" label="Declined" textOnly />;
    if (row.status === "PENDING")
      return (
        <Status kind="pendingApproval" label="Pending approval" textOnly />
      );
    if (row.checkedInDateIds.length > 0)
      return <Status kind="success" label={checkedInLabel(row)} textOnly />;
    return null;
  };

  return (
    <Section title="Related">
      {related.map((row, index) => (
        <ListRow
          key={row.localId}
          left={
            <GuestlistMarker
              color={row.guestlistColor}
              guestlistId={row.guestlistId}
            />
          }
          onPress={() => router.push(`/attendees/${row.localId}`)}
          right={
            <View style={styles.trailing}>
              {statusChip(row)}
              <Icon
                color={theme.colors.mutedText}
                name="chevron-forward"
                size="sm"
              />
            </View>
          }
          separator={index < related.length - 1}
          subtitle={subtitle(row)}
          title={row.name}
        />
      ))}
    </Section>
  );
};

const styles = StyleSheet.create({
  trailing: { alignItems: "center", flexDirection: "row", gap: 6 },
});
