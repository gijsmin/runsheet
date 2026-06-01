import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { ItemEditorTabs } from "@/modules/items/components/item-editor-tabs";

const meta = {
  title: "Dashboard/Items/ItemEditorTabs",
  component: ItemEditorTabs,
  args: {
    tab: "details",
    onChangeTab: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(48rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border-2 bg-surface">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "centered" },
} satisfies Meta<typeof ItemEditorTabs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const DetailsActive: Story = {
  args: { tab: "details" },
};

export const RulesActive: Story = {
  args: { tab: "rules" },
};
