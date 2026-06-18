import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { Stepper, type StepperStep } from "./stepper";

const checkoutSteps: StepperStep[] = [
  { id: "cart", label: "Cart" },
  { id: "details", label: "Details" },
  { id: "payment", label: "Payment" },
  { id: "done", label: "Confirmation" },
];

const setupSteps: StepperStep[] = [
  { id: "fields", label: "Add fields", description: "Choose what to collect" },
  { id: "layout", label: "Arrange layout", description: "Group and order" },
  { id: "rules", label: "Validation", description: "Required and formats" },
  { id: "review", label: "Review", description: "Publish the template" },
];

const meta = {
  title: "UI/Data Display/Stepper",
  component: Stepper,
  parameters: {
    layout: "centered",
  },
  args: {
    steps: checkoutSteps,
    current: 1,
  },
  decorators: [
    (Story) => (
      <div className="w-[min(40rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Stepper>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const current = canvas.getByText("Details").closest("li");
    await expect(current).toHaveAttribute("aria-current", "step");
  },
};

export const FirstStep: Story = {
  args: { current: 0 },
};

export const LastStep: Story = {
  args: { current: 3 },
};

export const Vertical: Story = {
  args: {
    steps: setupSteps,
    current: 1,
    orientation: "vertical",
  },
  decorators: [
    (Story) => (
      <div className="w-[min(22rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
};
