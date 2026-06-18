import type { Meta, StoryObj } from "@storybook/react-vite";
import { TabCountBadge } from "./tab-count-badge";

const meta = {
  title: "UI/Data Display/TabCountBadge",
  component: TabCountBadge,
  parameters: { layout: "centered" },
  args: { count: 4 },
} satisfies Meta<typeof TabCountBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Tones: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <span className="inline-flex items-center gap-2 text-muted-foreground text-sm">
        Pending <TabCountBadge count={4} />
      </span>
      <span className="inline-flex items-center gap-2 font-medium text-foreground text-sm">
        Approved <TabCountBadge count={12} active />
      </span>
      <span className="inline-flex items-center gap-2 text-muted-foreground text-sm">
        Declined{" "}
        <TabCountBadge
          count={128}
          className="bg-status-red-soft text-status-red-fg"
        />
      </span>
    </div>
  ),
};
