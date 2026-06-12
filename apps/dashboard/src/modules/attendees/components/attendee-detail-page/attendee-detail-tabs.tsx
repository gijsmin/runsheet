import { Tabs, TabsList, TabsTrigger } from "@runsheet/ui/components/ui/tabs";
import type { AttendeeDetailTab } from "@/modules/attendees/lib/attendee-routes";

export type AttendeeDetailTabDescriptor = {
  id: AttendeeDetailTab;
  label: string;
  count?: number | undefined;
};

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
            <span className="ml-1.5 text-text-4 tabular-nums">{tab.count}</span>
          ) : null}
        </TabsTrigger>
      ))}
    </TabsList>
  </Tabs>
);
