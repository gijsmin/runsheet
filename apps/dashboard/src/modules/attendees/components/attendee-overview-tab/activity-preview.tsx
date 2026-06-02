import type { ReactNode } from "react";
import { DrawerSection } from "@/components/drawer/drawer-section";
import type { AttendeeActivityNode } from "@/modules/attendees/api/use-attendee-activity";
import { ActivityRow } from "@/modules/workspaces/activity/components/activity-row";

/** Read-only actor lookup for the compact Overview activity preview. */
const EMPTY_ACTOR_OPTIONS = new Map();

export type AttendeeActivityPreview = {
  workspaceSlug: string;
  rows: readonly AttendeeActivityNode[];
  viewAll: ReactNode;
};

/**
 * Recent-activity preview shown at the bottom of Overview (design
 * `screens/detail` RECENT ACTIVITY). Rows reuse the shared `ActivityRow`; the
 * drawer supplies the slice + a "View all" link to the Activity tab.
 */
export const AttendeeActivityPreviewSection = ({
  title,
  preview,
}: {
  title: string;
  preview: AttendeeActivityPreview;
}) => {
  if (preview.rows.length === 0) return null;

  return (
    <DrawerSection title={title} action={preview.viewAll}>
      <div className="overflow-hidden rounded-[10px] border border-border-2">
        {preview.rows.map((row) => (
          <ActivityRow
            key={row.id}
            row={row}
            actorOptionsById={EMPTY_ACTOR_OPTIONS}
            compactTimestamp
            formatContext={{}}
            workspaceSlug={preview.workspaceSlug}
          />
        ))}
      </div>
    </DrawerSection>
  );
};
