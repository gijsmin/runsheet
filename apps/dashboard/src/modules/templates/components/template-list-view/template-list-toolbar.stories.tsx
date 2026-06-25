import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import {
  TEMPLATE_STATUS_COUNTS,
  TEMPLATE_TYPE_COUNTS,
} from "./__fixtures__/template-list-fixtures";
import { TemplateListToolbar } from "./template-list-toolbar";

const meta = {
  title: "Dashboard/Templates/List/TemplateListToolbar",
  component: TemplateListToolbar,
  parameters: { layout: "fullscreen" },
  args: {
    search: "",
    statusFilter: "active",
    typeFilter: "all",
    statusCounts: TEMPLATE_STATUS_COUNTS,
    typeCounts: TEMPLATE_TYPE_COUNTS,
    totalCount: 5,
    onSearchChange: fn(),
    onStatusFilterChange: fn(),
    onTypeFilterChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="bg-surface">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TemplateListToolbar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const TypingSearch: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.type(
      canvas.getByRole("textbox", { name: /Search templates/ }),
      "crew",
    );
    await expect(args.onSearchChange).toHaveBeenCalled();
  },
};
