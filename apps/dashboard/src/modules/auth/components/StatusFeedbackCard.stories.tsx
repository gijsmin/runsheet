import type { Meta, StoryObj } from "@storybook/react-vite";
import { CheckCircleIcon, LockIcon, MailIcon } from "lucide-react";
import { fn } from "storybook/test";
import { AuthCard } from "@/modules/auth/components/auth-card";
import { StatusFeedbackCard } from "@/modules/auth/components/status-feedback-card";

const meta = {
  title: "Dashboard/Auth/StatusFeedbackCard",
  component: StatusFeedbackCard,
  args: {
    icon: <MailIcon className="size-6" />,
    tone: "success",
    title: "Check your inbox",
    body: "We sent a recovery link to ops@example.com.",
    primaryCta: {
      label: "Back to sign in",
      to: "/login",
    },
  },
  decorators: [
    (Story) => (
      <div className="w-[min(26rem,calc(100vw-2rem))]">
        <AuthCard>
          <Story />
        </AuthCard>
      </div>
    ),
  ],
  parameters: {
    app: {
      route: "/forgot-password",
    },
    layout: "centered",
  },
} satisfies Meta<typeof StatusFeedbackCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SuccessLink: Story = {};

export const InfoButton: Story = {
  args: {
    icon: <CheckCircleIcon className="size-6" />,
    tone: "info",
    title: "Email verified",
    body: "Your account is ready to use.",
    primaryCta: {
      label: "Continue",
      onClick: fn(),
    },
    helper: "You can close this tab after continuing.",
  },
};

export const DangerAlert: Story = {
  args: {
    icon: <LockIcon className="size-6" />,
    tone: "danger",
    title: "Reset link expired",
    body: "Request a new link to continue resetting your password.",
    primaryCta: {
      label: "Request new link",
      to: "/forgot-password",
    },
    ctaVariant: "outline",
    alert: true,
  },
};
