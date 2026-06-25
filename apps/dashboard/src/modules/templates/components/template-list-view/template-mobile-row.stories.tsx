import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import {
  TEMPLATE_ARCHIVED_FIXTURE_ROW,
  TEMPLATE_CONNECTED_FIXTURE_ROW,
  TEMPLATE_UNCONNECTED_FIXTURE_ROW,
} from "./__fixtures__/template-list-fixtures";
import { TemplateMobileRow } from "./template-mobile-row";

const connectedRow = TEMPLATE_CONNECTED_FIXTURE_ROW;
const unconnectedRow = TEMPLATE_UNCONNECTED_FIXTURE_ROW;

const meta = {
  title: "Dashboard/Templates/List/TemplateMobileRow",
  component: TemplateMobileRow,
  parameters: { layout: "fullscreen" },
  args: { row: connectedRow, onSelect: fn() },
  decorators: [
    (Story) => (
      <div className="mx-auto w-[390px] bg-surface">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TemplateMobileRow>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Connected, active row (named connection + relative date). */
export const Connected: Story = {};

/** Unconnected row shows "Not connected". */
export const NotConnected: Story = { args: { row: unconnectedRow } };

/** Archived row. */
export const Archived: Story = { args: { row: TEMPLATE_ARCHIVED_FIXTURE_ROW } };

export const Taps: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /Attendee confirmation email/ }),
    );
    await expect(args.onSelect).toHaveBeenCalledWith("tpl-1");
  },
};
