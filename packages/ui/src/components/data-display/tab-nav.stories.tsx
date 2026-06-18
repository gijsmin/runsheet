import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  CreditCardIcon,
  SettingsIcon,
  ShieldIcon,
  UserIcon,
} from "lucide-react";
import { useState } from "react";
import { expect, within } from "storybook/test";
import { TabNav } from "./tab-nav";

const meta = {
  title: "UI/Data Display/TabNav",
  component: TabNav,
  parameters: { layout: "centered" },
  args: {
    value: "pending",
    onValueChange: () => {},
    ariaLabel: "Attendee status",
    items: [
      { value: "all", label: "All", count: 1000 },
      { value: "pending", label: "Pending", count: 4 },
      { value: "approved", label: "Approved", count: 842 },
      { value: "declined", label: "Declined", count: 158 },
    ],
  },
  decorators: [
    (Story) => (
      <div className="w-[min(34rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  render: (args) => {
    const [value, setValue] = useState(args.value);
    return (
      <TabNav
        {...args}
        value={value}
        onValueChange={(next) => {
          setValue(next);
          args.onValueChange(next);
        }}
      />
    );
  },
} satisfies Meta<typeof TabNav>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("tab", { name: /Pending/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  },
};

export const Vertical: Story = {
  args: {
    value: "account",
    orientation: "vertical",
    ariaLabel: "Account settings",
    items: [
      {
        value: "account",
        label: "Account",
        icon: <UserIcon className="size-4" />,
      },
      {
        value: "billing",
        label: "Billing",
        icon: <CreditCardIcon className="size-4" />,
      },
      {
        value: "security",
        label: "Security",
        icon: <ShieldIcon className="size-4" />,
      },
      {
        value: "advanced",
        label: "Advanced",
        icon: <SettingsIcon className="size-4" />,
      },
    ],
  },
  decorators: [
    (Story) => (
      <div className="w-56">
        <Story />
      </div>
    ),
  ],
};
