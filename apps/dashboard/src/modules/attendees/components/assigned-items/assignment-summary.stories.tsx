import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { AssignmentSummary } from "@/modules/attendees/components/assigned-items/assignment-summary";

const meta = {
  title: "Dashboard/Attendees/AssignedItems/AssignmentSummary",
  component: AssignmentSummary,
  args: {
    itemName: "Weekend Ticket",
    entries: [{ label: "Weekend", quantity: 2 }],
    overflow: 0,
    total: 2,
    requiresReview: false,
  },
  decorators: [
    (Story) => (
      <div className="w-[min(24rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "centered" },
} satisfies Meta<typeof AssignmentSummary>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Single date — one calm confirmation line. */
export const SingleDate: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/2× Weekend Ticket · Weekend will be assigned/i),
    ).toBeInTheDocument();
  },
};

/** Multi-date — total headline + a muted per-date breakdown. */
export const MultiDate: Story = {
  args: {
    entries: [
      { label: "Sat Jun 20", quantity: 2 },
      { label: "Sun Jun 21", quantity: 2 },
    ],
    total: 4,
    requiresReview: true,
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/4× Weekend Ticket will be assigned/i),
    ).toBeInTheDocument();
    await expect(canvas.getByText(/Sat Jun 20 · 2×/)).toBeInTheDocument();
    await expect(canvas.getByText(/Will require review/i)).toBeInTheDocument();
  },
};
