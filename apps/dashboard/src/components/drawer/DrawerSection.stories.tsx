import { Button } from "@runsheet/ui/components/ui/button";
import { Dialog } from "@runsheet/ui/components/ui/dialog";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import {
  CompactSelect,
  DangerZone,
  DestructiveConfirmationDialogContent,
  DrawerSection,
  PropertyRows,
} from "@/components/drawer/drawer-section";

const meta = {
  title: "Dashboard/Drawer/DrawerSection",
  component: DrawerSection,
  parameters: {
    layout: "padded",
    app: {},
  },
} satisfies Meta<typeof DrawerSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Plain: Story = {
  args: {
    children: (
      <p className="text-xs text-text-3">
        A drawer section without a title — just content inside the consistent
        section padding.
      </p>
    ),
  },
};

export const WithTitle: Story = {
  args: {
    title: "Details",
    children: (
      <PropertyRows
        rows={[
          { label: "Name", value: "Northstar Events" },
          { label: "Slug", value: "northstar-events" },
          { label: "Plan", value: "Pro · Monthly" },
        ]}
      />
    ),
  },
};

export const WithAction: Story = {
  args: {
    title: "Event access",
    action: (
      <Button type="button" variant="outline" size="sm">
        Add grant
      </Button>
    ),
    children: <p className="text-xs text-text-3">3 events · 1 grant pending</p>,
  },
};

const compactSelectStory: StoryObj<typeof CompactSelect> = {
  render: (args) => <CompactSelect {...args} />,
  args: {
    ariaLabel: "Role",
    value: "admin",
    valueLabel: "Admin",
    options: [
      { id: "owner", name: "Owner" },
      { id: "admin", name: "Admin" },
      { id: "viewer", name: "Viewer" },
    ],
    onValueChange: fn(),
  },
};

export const CompactSelectExample = compactSelectStory;

const dangerZoneStory: StoryObj<typeof DangerZone> = {
  render: (args) => <DangerZone {...args} />,
  args: {
    description:
      "Revoking access removes this member from every event in the workspace.",
    button: (
      <Button type="button" variant="outline" size="sm">
        Revoke access
      </Button>
    ),
  },
};

export const DangerZoneExample = dangerZoneStory;

const dangerZoneWithErrorStory: StoryObj<typeof DangerZone> = {
  render: (args) => <DangerZone {...args} />,
  args: {
    description:
      "Revoking access removes this member from every event in the workspace.",
    button: (
      <Button type="button" variant="outline" size="sm">
        Revoke access
      </Button>
    ),
    error: "Something went wrong. Try again in a moment.",
  },
};

export const DangerZoneWithError = dangerZoneWithErrorStory;

const destructiveDialogStory: StoryObj<
  typeof DestructiveConfirmationDialogContent
> = {
  render: (args) => (
    <Dialog open onOpenChange={() => {}}>
      <DestructiveConfirmationDialogContent {...args} />
    </Dialog>
  ),
  args: {
    title: "Revoke workspace access",
    description: (
      <>
        This will remove the member from every event in this workspace. They
        won't see this workspace again unless re-invited.
      </>
    ),
    entity: {
      name: "Ada Lovelace",
      email: "ada@example.com",
      seed: "ada@example.com",
    },
    confirmLabel: "Revoke access",
    onConfirm: fn(),
  },
};

export const DestructiveDialog = destructiveDialogStory;
