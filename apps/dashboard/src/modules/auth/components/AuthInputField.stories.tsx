import { Button } from "@runsheet/ui/components/ui/button";
import { FieldGroup } from "@runsheet/ui/components/ui/field";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { LockIcon, MailIcon } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Form } from "@/components/form/form";
import { AuthInputField } from "@/modules/auth/components/auth-input-field";

type DemoValues = {
  email: string;
  password: string;
};

type DemoProps = {
  showError?: boolean | undefined;
  readOnly?: boolean | undefined;
};

const AuthInputFieldPreview = ({
  showError = false,
  readOnly = false,
}: DemoProps) => {
  const form = useForm<DemoValues>({
    defaultValues: {
      email: "ops@example.com",
      password: "",
    },
  });

  useEffect(() => {
    if (showError) {
      form.setError("email", {
        type: "manual",
        message: "Enter a valid work email.",
      });
      return;
    }
    form.clearErrors("email");
  }, [form, showError]);

  return (
    <Form form={form} onSubmit={async () => undefined}>
      <FieldGroup className="gap-4">
        <AuthInputField
          control={form.control}
          name="email"
          id="storybook-auth-email"
          label="Work email"
          icon={<MailIcon aria-hidden="true" />}
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          readOnly={readOnly}
          description={
            readOnly ? "Locked to the invited workspace email." : undefined
          }
        />
        <AuthInputField
          control={form.control}
          name="password"
          id="storybook-auth-password"
          label="Password"
          icon={<LockIcon aria-hidden="true" />}
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          labelEnd={
            <button
              type="button"
              className="text-xs font-medium text-auth-link hover:text-auth-link-hover"
            >
              Forgot?
            </button>
          }
        />
      </FieldGroup>
      <Button type="submit" size="lg" className="mt-4 w-full">
        Continue
      </Button>
    </Form>
  );
};

const meta = {
  title: "Dashboard/Auth/AuthInputField",
  component: AuthInputFieldPreview,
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
} satisfies Meta<typeof AuthInputFieldPreview>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithError: Story = {
  args: {
    showError: true,
  },
};

export const ReadOnlyInviteEmail: Story = {
  args: {
    readOnly: true,
  },
};
