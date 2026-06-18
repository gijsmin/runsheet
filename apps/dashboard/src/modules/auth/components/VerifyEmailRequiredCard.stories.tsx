import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { VerifyEmailRequiredCard } from "@/modules/auth/components/verify-email-required-card";

const meta = {
  title: "Dashboard/Auth/VerifyEmailRequiredCard",
  component: VerifyEmailRequiredCard,
  args: {
    email: "alex@example.com",
    resending: false,
    onResend: fn(),
    onSignOut: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(26rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    app: {
      route: "/verify-email-required",
    },
    layout: "centered",
  },
} satisfies Meta<typeof VerifyEmailRequiredCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Resending: Story = {
  args: {
    resending: true,
  },
};
