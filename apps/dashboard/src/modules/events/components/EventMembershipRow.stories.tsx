import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import type { EventMembershipRecord } from "@/modules/events/api/use-event-memberships-query";
import { EventMembershipRow } from "@/modules/events/components/event-membership-row";

const createMembership = (
  overrides: Partial<EventMembershipRecord> = {},
): EventMembershipRecord => ({
  id: "evt_membership_morgan",
  createdAt: "2026-05-25T09:30:00.000Z",
  workspaceMember: {
    id: "mbr_morgan",
    status: "ACTIVE",
    user: {
      id: "usr_morgan",
      email: "morgan@example.com",
      firstName: "Morgan",
      lastName: "Admin",
      avatar: null,
    },
  },
  role: {
    id: "role_event_manager",
    name: "Event Manager",
    key: "event_manager",
    scope: "EVENT",
  },
  createdBy: {
    id: "usr_avery",
    firstName: "Avery",
    lastName: "Operations",
  },
  ...overrides,
});

const meta = {
  title: "Dashboard/Events/EventMembershipRow",
  component: EventMembershipRow,
  args: {
    membership: createMembership(),
    canMutate: true,
    busy: false,
    onChangeRole: fn(),
    onRevoke: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(54rem,calc(100vw-2rem))] overflow-hidden rounded-lg border border-border bg-surface">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof EventMembershipRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const EventManager: Story = {};

export const CheckInStaff: Story = {
  args: {
    membership: createMembership({
      id: "evt_membership_avery",
      workspaceMember: {
        id: "mbr_avery",
        status: "ACTIVE",
        user: {
          id: "usr_avery",
          email: "avery@example.com",
          firstName: "Avery",
          lastName: "Operations",
          avatar: null,
        },
      },
      role: {
        id: "role_checkin",
        name: "Check-in Staff",
        key: "checkin_staff",
        scope: "EVENT",
      },
    }),
  },
};

export const ViewerReadOnly: Story = {
  args: {
    canMutate: false,
    membership: createMembership({
      role: {
        id: "role_viewer",
        name: "Viewer",
        key: "viewer",
        scope: "EVENT",
      },
    }),
  },
};

export const GrantedBySystem: Story = {
  args: {
    membership: createMembership({
      id: "evt_membership_system",
      createdAt: "2026-05-20T15:45:00.000Z",
      createdBy: null,
    }),
  },
};

export const BusyActions: Story = {
  args: {
    busy: true,
  },
};

export const LongContent: Story = {
  args: {
    membership: createMembership({
      id: "evt_membership_long",
      workspaceMember: {
        id: "mbr_long",
        status: "ACTIVE",
        user: {
          id: "usr_long",
          email:
            "international.partner.operations.coordinator@example-partners.com",
          firstName: "International Partner",
          lastName: "Operations Coordinator",
          avatar: null,
        },
      },
      role: {
        id: "role_guestlist_manager",
        name: "Guestlist Manager With Extended Scope",
        key: "guestlist_manager",
        scope: "EVENT",
      },
    }),
  },
};
