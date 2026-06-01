import type { Meta, StoryObj } from "@storybook/react-vite";
import { type AttendeeStatus, StatusCircle } from "./status-circle";

const statuses: AttendeeStatus[] = [
  "invited",
  "submitted",
  "pending",
  "approved",
  "issued",
  "checked-in",
  "declined",
];

const meta = {
  title: "UI/Data Display/StatusCircle",
  component: StatusCircle,
  args: {
    status: "pending",
  },
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof StatusCircle>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Pending: Story = {};

export const AllStatuses: Story = {
  render: (args) => (
    <div className="grid gap-2 text-xs">
      {statuses.map((status) => (
        <div key={status} className="flex items-center gap-2">
          <StatusCircle {...args} status={status} />
          <span className="capitalize">{status.replace("-", " ")}</span>
        </div>
      ))}
    </div>
  ),
};

export const Large: Story = {
  args: {
    size: 28,
    status: "checked-in",
  },
};

export const CustomTitle: Story = {
  args: {
    status: "issued",
    title: "Ticket issued for attendee",
  },
};
