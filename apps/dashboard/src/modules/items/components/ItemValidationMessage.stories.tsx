import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { ItemValidationMessage } from "@/modules/items/components/item-validation-message";

const StatefulMessage = ({ children }: { children: ReactNode }) => (
  <div className="w-[min(420px,calc(100vw-2rem))]">
    <ItemValidationMessage>{children}</ItemValidationMessage>
  </div>
);

const meta = {
  title: "Dashboard/Items/ItemValidationMessage",
  component: StatefulMessage,
  args: {
    children: "Pick at least one event date, or switch to All dates.",
  },
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof StatefulMessage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

const MultipleErrorsBody = () => (
  <div className="flex flex-col gap-2">
    <ItemValidationMessage>
      Enter a positive total limit, or switch to Unlimited.
    </ItemValidationMessage>
    <ItemValidationMessage>
      Pick at least one guestlist, or switch to All guestlists.
    </ItemValidationMessage>
  </div>
);

export const MultipleErrors: StoryObj<typeof meta> = {
  render: () => (
    <div className="w-[min(420px,calc(100vw-2rem))]">
      <MultipleErrorsBody />
    </div>
  ),
};
