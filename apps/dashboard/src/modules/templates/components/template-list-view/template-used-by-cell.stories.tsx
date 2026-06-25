import type { Meta, StoryObj } from "@storybook/react-vite";
import { TemplateUsedByCell } from "./template-used-by-cell";

const meta = {
  title: "Dashboard/Templates/List/TemplateUsedByCell",
  component: TemplateUsedByCell,
  parameters: { layout: "centered" },
} satisfies Meta<typeof TemplateUsedByCell>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A named connection (Storybook fixtures only — production uses a count). */
export const Named: Story = {
  args: { usedBy: { kind: "named", label: "Artists guestlist" } },
};

/** Live data: N referencing guestlists. */
export const Count: Story = {
  args: { usedBy: { kind: "count", count: 2 } },
};

/** No connection. */
export const NotConnected: Story = {
  args: { usedBy: { kind: "none" } },
};
