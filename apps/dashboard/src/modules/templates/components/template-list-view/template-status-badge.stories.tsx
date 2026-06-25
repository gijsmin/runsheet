import type { Meta, StoryObj } from "@storybook/react-vite";
import { TemplateStatusBadge } from "./template-status-badge";

const meta = {
  title: "Dashboard/Templates/List/TemplateStatusBadge",
  component: TemplateStatusBadge,
  parameters: { layout: "centered" },
} satisfies Meta<typeof TemplateStatusBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Active / Archived in both the soft (desktop) and outline (mobile) variants. */
export const Variants: Story = {
  args: { status: "ACTIVE" },
  render: () => (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <TemplateStatusBadge status="ACTIVE" />
        <TemplateStatusBadge status="ARCHIVED" />
      </div>
      <div className="flex items-center gap-2">
        <TemplateStatusBadge status="ACTIVE" variant="outline" />
        <TemplateStatusBadge status="ARCHIVED" variant="outline" />
      </div>
    </div>
  ),
};
