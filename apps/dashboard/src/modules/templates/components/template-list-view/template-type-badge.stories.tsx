import type { Meta, StoryObj } from "@storybook/react-vite";
import { TEMPLATE_TYPE_ORDER } from "../../lib/template-type-ui";
import { TemplateTypeBadge } from "./template-type-badge";

const meta = {
  title: "Dashboard/Templates/List/TemplateTypeBadge",
  component: TemplateTypeBadge,
  parameters: { layout: "centered" },
} satisfies Meta<typeof TemplateTypeBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

/** All four type labels with their category dots. */
export const AllTypes: Story = {
  args: { type: "BRIEFING_PAGE" },
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      {TEMPLATE_TYPE_ORDER.map((type) => (
        <TemplateTypeBadge key={type} type={type} />
      ))}
    </div>
  ),
};
