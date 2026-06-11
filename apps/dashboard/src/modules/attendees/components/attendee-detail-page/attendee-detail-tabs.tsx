import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@runsheet/ui/components/ui/tabs";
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
      className="flex h-auto w-full justify-start gap-0.5 rounded-none border-border-2 border-b p-0 max-lg:-mx-4 max-lg:w-auto max-lg:px-4"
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
