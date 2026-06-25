import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import {
  TEMPLATE_LIST_FIXTURE_ROWS,
  TEMPLATE_STATUS_COUNTS,
  TEMPLATE_TYPE_COUNTS,
} from "./__fixtures__/template-list-fixtures";
import { TemplateMobileList } from "./template-mobile-list";

const meta = {
  title: "Dashboard/Templates/List/TemplateMobileList",
  component: TemplateMobileList,
  parameters: { layout: "fullscreen" },
  args: {
    rows: TEMPLATE_LIST_FIXTURE_ROWS,
    statusFilter: "active",
    typeFilter: "all",
    statusCounts: TEMPLATE_STATUS_COUNTS,
    typeCounts: TEMPLATE_TYPE_COUNTS,
    connectedCount: 2,
    onStatusFilterChange: fn(),
    onTypeFilterChange: fn(),
    onSelect: fn(),
  },
  decorators: [
    (Story) => (
      <div className="mx-auto w-[390px] bg-surface">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TemplateMobileList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const TapsRow: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /Crew access briefing/ }),
    );
    await expect(args.onSelect).toHaveBeenCalledWith("tpl-3");
  },
};
