import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { MembersToolbar } from "@/modules/workspaces/members/components/members-list-toolbar";
import { DEFAULT_MEMBER_LIST_FILTERS } from "@/modules/workspaces/members/lib/member-list-filtering";

const roles = [
  { id: "role_admin", name: "Admin" },
  { id: "role_event_creator", name: "Event creator" },
  { id: "role_guestlist_manager", name: "Guestlist manager" },
];

const meta = {
  title: "Dashboard/Members/MembersListToolbar",
  component: MembersToolbar,
  args: {
    search: DEFAULT_MEMBER_LIST_FILTERS,
    roles,
    onSearchChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(64rem,calc(100vw-2rem))] px-5 py-3">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: {},
  },
} satisfies Meta<typeof MembersToolbar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithSearchTerm: Story = {
  args: {
    search: { ...DEFAULT_MEMBER_LIST_FILTERS, search: "alex" },
  },
};

export const FilteredByRole: Story = {
  args: {
    search: { ...DEFAULT_MEMBER_LIST_FILTERS, roleId: "role_admin" },
  },
};

export const FilteredByPending: Story = {
  args: {
    search: { ...DEFAULT_MEMBER_LIST_FILTERS, status: "pending" },
  },
};

export const FilteredByNoEventAccess: Story = {
  args: {
    search: {
      ...DEFAULT_MEMBER_LIST_FILTERS,
      eventAccess: "no-event-access",
    },
  },
};
