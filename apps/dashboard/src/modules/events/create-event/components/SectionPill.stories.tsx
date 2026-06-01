import type { Meta, StoryObj } from "@storybook/react-vite";
import { SectionPill } from "@/modules/events/create-event/components/section-pill";

const meta = {
  title: "Dashboard/Events/CreateEvent/SectionPill",
  component: SectionPill,
  args: {
    variant: "required",
    children: "Required",
  },
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof SectionPill>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Required: Story = {};

export const Optional: Story = {
  args: {
    variant: "optional",
    children: "Optional",
  },
};
