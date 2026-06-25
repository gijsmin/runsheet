import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn, userEvent, within } from "storybook/test";
import { GuestlistDetailPanel } from "@/modules/guestlists/components/guestlist-detail-panel";
import { createMockGuestlist } from "@/storybook/mocks/factories";

const baseGuestlist = createMockGuestlist();

const baseArgs = {
  mode: { kind: "edit" as const, guestlist: baseGuestlist },
  tab: "details" as const,
  workspaceSlug: "runsheet",
  briefingTemplates: [
    { id: "tpl_briefing", name: "Arrival & access briefing" },
    { id: "tpl_crew", name: "Crew briefing" },
  ],
  canCreate: true,
  canUpdate: true,
  canArchive: true,
  canRestore: true,
  canReadFields: true,
  canManageFields: true,
  customFieldsEnabled: true,
  eventArchived: false,
  viewOnly: false,
  onStartCreate: fn(),
  onCancelCreate: fn(),
  onCloseEditor: fn(),
  onChangeTab: fn(),
  onCreate: fn(),
  onUpdate: fn(),
  onArchive: fn(),
  onRestore: fn(),
  onDirtyChange: fn(),
  onAddField: fn(),
  onEditField: fn(),
  onArchiveField: fn(),
  onRestoreField: fn(),
  onReorderFields: fn(),
};

const meta = {
  title: "Dashboard/Guestlists/GuestlistDetailPanel",
  component: GuestlistDetailPanel,
  args: baseArgs,
  decorators: [
    (Story) => (
      <div className="flex h-[90vh] w-[min(40rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border bg-canvas">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof GuestlistDetailPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const CreateMode: Story = {
  args: {
    mode: { kind: "create" },
  },
};

export const EditingActive: Story = {};

export const EditingArchived: Story = {
  args: {
    mode: {
      kind: "edit",
      guestlist: createMockGuestlist({ status: "ARCHIVED" }),
    },
  },
};

export const ViewOnly: Story = {
  args: {
    viewOnly: true,
    canUpdate: false,
    canArchive: false,
    canRestore: false,
    canManageFields: false,
  },
};

export const EventArchived: Story = {
  args: {
    eventArchived: true,
    canUpdate: false,
    canArchive: false,
    canRestore: false,
    canManageFields: false,
  },
};

export const Empty: Story = {
  args: {
    mode: { kind: "empty" },
  },
};

export const EditingDirty: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nameInput = await canvas.findByDisplayValue("VIP Guests");
    await userEvent.click(nameInput);
    await userEvent.type(nameInput, " — updated");
  },
};

export const EditingWithPrefixError: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const prefixInput = await canvas.findByDisplayValue("VIP");
    await userEvent.click(prefixInput);
    await userEvent.keyboard("{Backspace>3/}AB");
    const saveButton = canvas.getByRole("button", { name: /Save changes/i });
    await userEvent.click(saveButton);
  },
};

export const EditingMobile: Story = {
  parameters: {
    viewport: { defaultViewport: "mobileSm" },
  },
};

export const CreateModeMobile: Story = {
  args: {
    mode: { kind: "create" },
  },
  parameters: {
    viewport: { defaultViewport: "mobileSm" },
  },
};
