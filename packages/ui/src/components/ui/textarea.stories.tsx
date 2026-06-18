import type { Meta, StoryObj } from "@storybook/react-vite";
import { Textarea } from "./textarea";

const meta = {
  title: "UI/Primitives/Textarea",
  component: Textarea,
  args: {
    placeholder: "Add a note for the door team…",
  },
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div className="w-72">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Textarea>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithValue: Story = {
  args: {
    defaultValue:
      "VIP guests enter through the west gate. Confirm wristbands before seating.",
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    defaultValue: "Briefing is locked once the event starts.",
  },
};

export const Invalid: Story = {
  args: {
    "aria-invalid": true,
    defaultValue: "Too short",
  },
};
