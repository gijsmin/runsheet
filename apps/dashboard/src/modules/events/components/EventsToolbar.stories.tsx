import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { fn } from "storybook/test";
import { EventsToolbar } from "@/modules/events/components/events-toolbar";
import {
  DEFAULT_EVENT_LIST_SEARCH,
  type EventListSearch,
} from "@/modules/events/lib/event-list-search";

type EventsToolbarStoryProps = React.ComponentProps<typeof EventsToolbar>;

const defaultCounts = {
  all: 24,
  draft: 3,
  upcoming: 8,
  active: 6,
  past: 5,
  archived: 2,
} satisfies NonNullable<EventsToolbarStoryProps["tabCounts"]>;

const StatefulEventsToolbar = (args: EventsToolbarStoryProps) => {
  const [search, setSearch] = useState<EventListSearch>(args.search);

  useEffect(() => {
    setSearch(args.search);
  }, [args.search]);

  return (
    <EventsToolbar
      {...args}
      search={search}
      onSearchChange={(nextSearch) => {
        args.onSearchChange(nextSearch);
        setSearch(nextSearch);
      }}
    />
  );
};

const meta = {
  title: "Dashboard/Events/EventsToolbar",
  component: EventsToolbar,
  args: {
    search: DEFAULT_EVENT_LIST_SEARCH,
    onSearchChange: fn(),
    tabCounts: defaultCounts,
  },
  render: (args) => <StatefulEventsToolbar {...args} />,
  decorators: [
    (Story) => (
      <div className="w-[min(60rem,calc(100vw-2rem))] rounded-lg border border-border bg-background p-4">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof EventsToolbar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllEvents: Story = {};

export const ActiveEvents: Story = {
  args: {
    search: {
      view: "active",
      sort: "date",
      dir: "desc",
    },
  },
};

export const SearchAndArchivedFilter: Story = {
  args: {
    search: {
      view: "archived",
      search: "sponsor reception",
      sort: "updated",
      dir: "desc",
    },
    tabCounts: {
      archived: 2,
    },
  },
};

export const WithoutCounts: Story = {
  args: {
    tabCounts: undefined,
  },
};

export const NarrowViewport: Story = {
  decorators: [
    (Story) => (
      <div className="w-[22rem] rounded-lg border border-border bg-background p-4">
        <Story />
      </div>
    ),
  ],
};
