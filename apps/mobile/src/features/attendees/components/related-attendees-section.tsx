import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import type { OutboxActionScope } from "@/sync/use-after-outbox-change";
import { useTheme } from "@/theme/theme-provider";
import { ListRow } from "@/ui/list-row";
import { Section } from "@/ui/section";
import { Status } from "@/ui/status";
import { useRelatedAttendees } from "../hooks/use-attendee-remarks";
import { guestlistBarColor } from "../lib/guestlist-color";
import { relationTypeLabel } from "../lib/relation-type-label";
import type { RelatedAttendeeRowModel } from "../repositories/attendee-remark-repository";

type RelatedAttendeesSectionProps = {
  attendeeLocalId: string;
  syncScope: OutboxActionScope;
};

/**
 * Operational relationships (plus-one, driver, group lead …). Tapping a row
 * pushes that attendee's own detail, so the operator can hop through a party
 * and return with the back gesture. Counterparts the device hasn't synced
 * simply don't appear; an empty list renders no section at all.
 */
export const RelatedAttendeesSection = ({
  attendeeLocalId,
  syncScope,
}: RelatedAttendeesSectionProps) => {
  const { theme } = useTheme();
  const router = useRouter();
  const related = useRelatedAttendees(attendeeLocalId, syncScope);
  if (related.length === 0) return null;

  const subtitle = (row: RelatedAttendeeRowModel): string =>
    [row.displayId, row.guestlistName, relationTypeLabel(row.relationType)]
      .filter((part): part is string => part !== null && part.length > 0)
      .join(" · ");

  const statusChip = (row: RelatedAttendeeRowModel) => {
    if (row.status === "DECLINED")
      return <Status kind="destructive" label="Declined" />;
    if (row.status === "PENDING")
      return <Status kind="neutral" label="Awaiting approval" />;
    if (row.checkedIn) return <Status kind="success" label="Checked in" />;
    return null;
  };

  return (
    <Section title="Related attendees">
      {related.map((row, index) => (
        <ListRow
          key={row.localId}
          left={
            <View
              style={[
                styles.dot,
                {
                  backgroundColor: guestlistBarColor(
                    row.guestlistId,
                    row.guestlistColor,
                    theme.scheme,
                    theme.colors.mutedText,
                  ),
                },
              ]}
            />
          }
          onPress={() => router.push(`/attendees/${row.localId}`)}
          right={statusChip(row)}
          separator={index < related.length - 1}
          subtitle={subtitle(row)}
          title={row.name}
        />
      ))}
    </Section>
  );
};

const styles = StyleSheet.create({
  dot: { borderRadius: 4, height: 8, width: 8 },
});
