import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import type {
  EventMemberOption,
  EventRoleOption,
} from "@/modules/events/api/use-event-membership-options";
import type { EventMembershipRecord } from "@/modules/events/api/use-event-memberships-query";
import { EventMembersView } from "@/modules/events/components/event-members-view";

const role = (overrides: Partial<EventRoleOption> = {}): EventRoleOption => ({
  id: "role_event_manager",
  name: "Event Manager",
  key: "event_manager",
  description: null,
  isSystem: true,
  ...overrides,
});

const eventRoles: EventRoleOption[] = [
  role(),
  role({
    id: "role_checkin",
    name: "Check-in Staff",
    key: "checkin_staff",
  }),
  role({
    id: "role_viewer",
    name: "Viewer",
    key: "viewer",
  }),
];

const membership = (
  overrides: Partial<EventMembershipRecord> = {},
): EventMembershipRecord => ({
  id: "evt_membership_emma",
  createdAt: "2026-05-12T10:00:00.000Z",
  workspaceMember: {
    id: "mbr_emma",
    status: "ACTIVE",
    user: {
      id: "usr_emma",
      email: "emma@runsheet.test",
      firstName: "Emma",
      lastName: "Jansen",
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
    id: "usr_gijs",
    firstName: "Gijs",
    lastName: "Min",
  },
  ...overrides,
});

const sampleMembers: EventMemberOption[] = [
  {
    id: "mbr_lucas",
    user: {
      id: "usr_lucas",
      email: "lucas@runsheet.test",
      firstName: "Lucas",
      lastName: "Smit",
      avatar: null,
    },
  },
  {
    id: "mbr_noah",
    user: {
      id: "usr_noah",
      email: "noah@runsheet.test",
      firstName: "Noah",
      lastName: "Bakker",
      avatar: null,
    },
  },
];

const sampleMemberships = [
  membership(),
  membership({
    id: "evt_membership_noah",
    workspaceMember: {
      id: "mbr_noah",
      status: "ACTIVE",
      user: {
        id: "usr_noah",
        email: "noah@runsheet.test",
        firstName: "Noah",
        lastName: "Bakker",
        avatar: null,
      },
    },
    role: {
      id: "role_checkin",
      name: "Check-in Staff",
      key: "checkin_staff",
      scope: "EVENT",
    },
    createdAt: "2026-05-14T10:00:00.000Z",
  }),
  membership({
    id: "evt_membership_sophie",
    workspaceMember: {
      id: "mbr_sophie",
      status: "ACTIVE",
      user: {
        id: "usr_sophie",
        email: "sophie@runsheet.test",
        firstName: "Sophie",
        lastName: "de Vries",
        avatar: null,
      },
    },
    role: {
      id: "role_viewer",
      name: "Viewer",
      key: "viewer",
      scope: "EVENT",
    },
    createdAt: "2026-05-18T10:00:00.000Z",
  }),
];

const baseArgs = {
  eventName: "Spring Gala 2026",
  memberships: sampleMemberships,
  fetching: false,
  loadError: null,
  canMutate: true,
  readOnlyReason: null,
  busy: false,
  candidateMembers: sampleMembers,
  loadingOptions: false,
  optionsError: null,
  rolesForMember: () => eventRoles,
  rolesForChangingMember: eventRoles,
  addOpen: false,
  changing: null,
  removing: null,
  retryGrant: null,
  retryGrantErrorKey: null,
  addDisabled: false,
  onOpenAdd: fn(),
  onCloseAdd: fn(),
  onGrant: fn(),
  onCloseChange: fn(),
  onSelectForChange: fn(),
  onChangeRole: fn(),
  onCloseRevoke: fn(),
  onSelectForRevoke: fn(),
  onRevoke: fn(),
  onRetryGrant: fn(),
  onRetryGrantFailed: fn(),
  onRetryLoad: fn(),
};

const meta = {
  title: "Dashboard/Events/EventMembersView",
  component: EventMembersView,
  args: baseArgs,
  decorators: [
    (Story) => (
      <div className="min-h-screen bg-background px-4 md:px-8">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof EventMembersView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Loaded: Story = {};

export const Loading: Story = {
  args: {
    memberships: [],
    fetching: true,
  },
};

export const Empty: Story = {
  args: {
    memberships: [],
    fetching: false,
  },
};

export const EmptyReadOnly: Story = {
  args: {
    memberships: [],
    fetching: false,
    canMutate: false,
    readOnlyReason: "permission",
  },
};

export const ArchivedEvent: Story = {
  args: {
    canMutate: false,
    readOnlyReason: "archived",
    addDisabled: true,
  },
};

export const PermissionReadOnly: Story = {
  args: {
    canMutate: false,
    readOnlyReason: "permission",
    addDisabled: true,
  },
};

export const AddDialogOpen: Story = {
  args: {
    addOpen: true,
  },
};

export const ChangeRoleDialogOpen: Story = {
  args: {
    changing: sampleMemberships[0] ?? null,
  },
};

export const RevokeDialogOpen: Story = {
  args: {
    removing: sampleMemberships[2] ?? null,
  },
};

export const PartialFailureRetryBanner: Story = {
  args: {
    retryGrant: {
      workspaceMembershipId: "mbr_noah",
      eventId: "evt_spring_gala",
      roleId: "role_event_manager",
    },
    retryGrantErrorKey: null,
  },
};

export const LoadError: Story = {
  args: {
    memberships: [],
    fetching: false,
    loadError: new Error("Failed to load"),
  },
};
