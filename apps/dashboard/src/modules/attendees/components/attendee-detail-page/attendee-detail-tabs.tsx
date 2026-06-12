import { Tabs, TabsList, TabsTrigger } from "@runsheet/ui/components/ui/tabs";
import { cn } from "@runsheet/ui/lib/utils";
import type { AttendeeDetailTab } from "@/modules/attendees/lib/attendee-routes";

export type AttendeeDetailTabDescriptor = {
  id: AttendeeDetailTab;
  label: string;
  count?: number | undefined;
};

/**
 * Compact count pill inside a tab label. The active tab's count uses the soft
 * brand fill (same recipe as the toolbar filter chips) so the relevant count is
 * easy to scan; inactive tabs stay muted. Kept small so the tab row never reads
 * as noisy.
 */
const TabCountBadge = ({
  count,
  active,
}: {
  count: number;
  active: boolean;
}) => (
  <span
    className={cn(
      "ml-1.5 grid h-4 min-w-4 place-items-center rounded-full px-1 font-medium text-xxs tabular-nums",
      active ? "bg-brand-soft text-brand-soft-fg" : "bg-surface-3 text-text-3",
    )}
  >
    {count}
  </span>
);

export const AttendeeDetailTabs = ({
  tabs,
  active,
  onSelect,
}: {
  tabs: AttendeeDetailTabDescriptor[];
  active: AttendeeDetailTab;
  onSelect: (tab: AttendeeDetailTab) => void;
}) => (
  <Tabs
    value={active}
    onValueChange={(value) => onSelect(value as AttendeeDetailTab)}
    className="mt-4.5 gap-0"
  >
    <TabsList
      variant="line"
      // The four nowrap tabs need ~348px; below that (e.g. 320px) they can't
      // fit and, with the list's overflow visible, spill into page-level
      // horizontal scroll. Contain that overflow as an in-row scroll, but only
      // under 360px: setting overflow-x forces overflow-y to `auto`, which would
      // clip the line-variant active underline (it paints ~5px below the list
      // box). Scoping below 360px keeps every width where the tabs already fit
      // (≥360px, incl. the 390/768 baselines) — and their underline — untouched.
      className="flex h-auto w-full justify-start gap-0.5 rounded-none border-border-2 border-b p-0 max-lg:-mx-4 max-lg:w-auto max-lg:px-4 max-[359px]:overflow-x-auto"
    >
      {tabs.map((tab) => (
        <TabsTrigger
          key={tab.id}
          value={tab.id}
          className="h-auto flex-none rounded-t-md px-3 py-2 font-medium text-xs text-text-3 max-lg:flex-1 data-active:text-foreground"
        >
          {tab.label}
          {tab.count !== undefined ? (
            <TabCountBadge count={tab.count} active={tab.id === active} />
          ) : null}
        </TabsTrigger>
      ))}
    </TabsList>
  </Tabs>
);
