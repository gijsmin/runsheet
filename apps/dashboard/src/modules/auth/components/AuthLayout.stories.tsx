import { Button } from "@runsheet/ui/components/ui/button";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AuthCard } from "@/modules/auth/components/auth-card";
import { AuthLayout } from "@/modules/auth/components/auth-layout";

const AuthLayoutPreview = () => (
  <AuthLayout>
    <AuthCard dataRoute="storybook-auth-layout">
      <h1 className="text-2xl font-semibold leading-heading tracking-display text-foreground sm:text-heading">
        Reset your password
      </h1>
      <p className="mt-2 mb-5 text-sm leading-body text-text-3">
        Choose a new password to recover access to your workspace.
      </p>
      <Button type="button" size="lg" className="w-full">
        Update password
      </Button>
    </AuthCard>
  </AuthLayout>
);

const meta = {
  title: "Dashboard/Auth/AuthLayout",
  component: AuthLayoutPreview,
  parameters: {
    layout: "fullscreen",
  },
} satisfies Meta<typeof AuthLayoutPreview>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
