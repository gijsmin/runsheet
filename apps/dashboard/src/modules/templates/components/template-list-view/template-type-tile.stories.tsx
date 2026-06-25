import type { Meta, StoryObj } from "@storybook/react-vite";
import { TEMPLATE_TYPE_ORDER } from "../../lib/template-type-ui";
import { TemplateTypeTile } from "./template-type-tile";

const meta = {
  title: "Dashboard/Templates/List/TemplateTypeTile",
  component: TemplateTypeTile,
  parameters: { layout: "centered" },
} satisfies Meta<typeof TemplateTypeTile>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Every type at every size — the tint + icon come from the central metadata. */
export const AllTypes: Story = {
  args: { type: "BRIEFING_PAGE" },
  render: () => (
    <div className="flex flex-col gap-4">
      {(["sm", "md", "lg"] as const).map((size) => (
        <div key={size} className="flex items-center gap-3">
          {TEMPLATE_TYPE_ORDER.map((type) => (
            <TemplateTypeTile key={type} type={type} size={size} />
          ))}
        </div>
      ))}
    </div>
  ),
};
