import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { PermissionDraftEditor } from "@/modules/workspaces/roles/components/permission-draft-editor";

const permissions = [
  {
    key: "workspace.view",
    label: "View workspace",
    description: "Read workspace settings.",
    category: "workspace",
  },
  {
    key: "workspace.update",
    label: "Update workspace",
    description: "Modify workspace settings.",
    category: "workspace",
  },
  {
    key: "workspace.members.view",
    label: "View members",
    description: "See the workspace member list.",
    category: "members",
  },
  {
    key: "workspace.members.invite",
    label: "Invite members",
    description: "Send invitations to new members.",
    category: "members",
  },
  {
    key: "workspace.members.update",
    label: "Update members",
    description: "Change member roles.",
    category: "members",
  },
  {
    key: "workspace.members.remove",
    label: "Remove members",
    description: "Remove members from the workspace.",
    category: "members",
  },
  {
    key: "workspace.roles.view",
    label: "View roles",
    description: "See custom roles.",
    category: "roles",
  },
  {
    key: "workspace.roles.create",
    label: "Create roles",
    description: "Define new custom roles.",
    category: "roles",
  },
  {
    key: "event.view",
    label: "View events",
    description: "See events in this workspace.",
    category: "events",
  },
  {
    key: "event.update",
    label: "Update events",
    description: "Modify event settings.",
    category: "events",
  },
  {
    key: "item.assign",
    label: "Assign items",
    description: "Assign and remove items for attendees.",
    category: "items",
  },
  {
    key: "attendee.view",
    label: "View attendees",
    description: "See attendees for assigned events.",
    category: "attendees",
  },
  {
    key: "attendee.create",
    label: "Create attendees",
    description: "Add new attendees to a guestlist.",
    category: "attendees",
  },
  {
    key: "attendee.update",
    label: "Update attendees",
    description: "Edit attendee details.",
    category: "attendees",
  },
  {
    key: "attendee.change_guestlist",
    label: "Change attendee guestlist",
    description: "Move attendees between guestlists.",
    category: "attendees",
  },
  {
    key: "attendee.activity.view",
    label: "View attendee activity",
    description: "See activity history for attendees.",
    category: "attendees",
  },
  {
    key: "activity.view",
    label: "View activity",
    description: "Read the workspace activity log.",
    category: "activity",
  },
];

const meta = {
  title: "Dashboard/Roles/PermissionDraftEditor",
  component: PermissionDraftEditor,
  args: {
    permissions,
    roleScope: "WORKSPACE",
    selectedPermissionKeys: new Set<string>([
      "workspace.view",
      "workspace.members.view",
      "event.view",
    ]),
    onSelectedPermissionKeysChange: fn(),
    canEdit: true,
  },
  decorators: [
    (Story) => (
      <div className="w-[min(40rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: {},
  },
} satisfies Meta<typeof PermissionDraftEditor>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Editable: Story = {};

export const EventScope: Story = {
  args: {
    roleScope: "EVENT",
    selectedPermissionKeys: new Set<string>([
      "event.view",
      "attendee.view",
      "attendee.create",
      "item.assign",
    ]),
  },
};

export const ReadOnly: Story = {
  args: {
    canEdit: false,
  },
};

export const AllEnabled: Story = {
  args: {
    selectedPermissionKeys: new Set(permissions.map((p) => p.key)),
  },
};

export const NoneEnabled: Story = {
  args: {
    selectedPermissionKeys: new Set<string>(),
  },
};

export const EmptyCatalog: Story = {
  args: {
    permissions: [],
  },
};
