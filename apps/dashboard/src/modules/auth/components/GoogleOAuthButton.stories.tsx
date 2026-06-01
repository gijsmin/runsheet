import type { Meta, StoryObj } from "@storybook/react-vite";
import { GoogleOAuthButton } from "@/modules/auth/components/google-oauth-button";

const meta = {
  title: "Dashboard/Auth/GoogleOAuthButton",
  component: GoogleOAuthButton,
  args: {
    intent: "sign_in",
    next: "/demo/events",
    className: "w-full",
  },
  decorators: [
    (Story) => (
      <div className="w-[min(24rem,calc(100vw-2rem))] rounded-auth-card border bg-card p-8 shadow-[var(--shadow-card-auth)]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof GoogleOAuthButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SignIn: Story = {};

export const SignUp: Story = {
  args: {
    label: "Sign up with Google",
  },
};

export const InvitationAccept: Story = {
  args: {
    intent: "invitation_accept",
    invitationToken: "invite_demo_token",
    next: "/invite/invite_demo_token",
    label: "Accept invite with Google",
  },
};
