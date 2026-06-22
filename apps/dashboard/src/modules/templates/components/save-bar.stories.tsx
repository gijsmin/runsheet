import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { TemplateSaveBar } from "@/modules/templates/components/save-bar";

const meta = {
  title: "Dashboard/Templates/TemplateSaveBar",
  component: TemplateSaveBar,
  args: {
    state: "dirty",
    canSave: true,
    onCancel: fn(),
    onSave: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(48rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border-2 bg-surface">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "centered" },
} satisfies Meta<typeof TemplateSaveBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Unsaved: Story = {};
export const Saving: Story = { args: { state: "saving" } };
export const Saved: Story = { args: { state: "saved" } };
export const Errored: Story = { args: { state: "error" } };
export const ViewOnly: Story = { args: { state: "idle", canSave: false } };
