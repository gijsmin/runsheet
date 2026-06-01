import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";
import { SidebarProvider } from "../ui/sidebar";
import { WorkspacePaneTopbar } from "./workspace-topbar";

const meta = {
  title: "UI/Layout/WorkspaceTopbar",
  component: WorkspacePaneTopbar,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <SidebarProvider>
        <div className="m-4 w-[min(48rem,calc(100vw-4rem))] self-start overflow-hidden rounded-lg border border-border-1">
          <Story />
        </div>
      </SidebarProvider>
    ),
  ],
} satisfies Meta<typeof WorkspacePaneTopbar>;

export default meta;

type Story = StoryObj<typeof meta>;

const NewItemButton = (
  <button
    type="button"
    className="rounded-md bg-primary px-2.5 py-1 text-primary-foreground text-sm"
  >
    New item
  </button>
);

/** Main-pane topbar with only breadcrumbs (max two entries). */
export const BreadcrumbsOnly: Story = {
  args: {
    breadcrumbs: [{ label: "Settings" }, { label: "Items" }],
  },
};

/** Main-pane topbar with breadcrumbs and a right-aligned primary action. */
export const WithAction: Story = {
  args: {
    breadcrumbs: [{ label: "Settings" }, { label: "Items" }],
    action: NewItemButton,
  },
};

/** Main-pane topbar with the mobile sidebar trigger (visible below `md`). */
export const WithSidebarTrigger: Story = {
  args: {
    showSidebarTrigger: true,
    sidebarTriggerLabel: "Open sidebar",
    breadcrumbs: [{ label: "Settings" }, { label: "Items" }],
    action: NewItemButton,
  },
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByLabelText("Open sidebar")).toBeVisible();
  },
};

/** Detail-pane topbar with a title and a close affordance. */
export const WithClose: Story = {
  args: {
    title: "VIP Wristband",
    onClose: fn(),
    closeLabel: "Close",
  },
  play: async ({ canvasElement }) => {
    expect(
      canvasElement.querySelector('[data-component="WorkspaceCloseButton"]'),
    ).not.toBeNull();
  },
};
