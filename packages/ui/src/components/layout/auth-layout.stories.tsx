import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "../ui/field";
import { Input } from "../ui/input";
import { AuthCard, AuthLayout } from "./auth-layout";

const meta = {
  title: "UI/Layout/AuthLayout",
  component: AuthLayout,
  args: {
    children: null,
  },
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof AuthLayout>;

export default meta;

type Story = StoryObj<typeof meta>;

const legalLinks = (
  <ul className="flex items-center justify-center gap-4 text-muted-foreground text-xs sm:justify-start">
    <li>Privacy</li>
    <li>Terms</li>
    <li>Security</li>
  </ul>
);

/** Sign-in screen: brand row, centered auth card with a form, legal footer. */
export const SignIn: Story = {
  render: () => (
    <AuthLayout brandLabel="Runsheet" legalLinks={legalLinks}>
      <AuthCard>
        <div className="flex flex-col gap-1">
          <h1 className="font-semibold text-lg tracking-tight">Welcome back</h1>
          <p className="text-muted-foreground text-sm">
            Sign in to your Runsheet workspace.
          </p>
        </div>
        <FieldGroup className="mt-6">
          <Field>
            <FieldLabel htmlFor="email">Work email</FieldLabel>
            <Input id="email" type="email" placeholder="you@company.com" />
          </Field>
          <Field>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <Input id="password" type="password" placeholder="••••••••" />
            <FieldDescription>
              <span className="text-brand">Forgot your password?</span>
            </FieldDescription>
          </Field>
          <Button className="w-full">Sign in</Button>
        </FieldGroup>
      </AuthCard>
    </AuthLayout>
  ),
};

/** Invitation accept screen using the wider card. */
export const Invitation: Story = {
  render: () => (
    <AuthLayout brandLabel="Runsheet" legalLinks={legalLinks}>
      <AuthCard size="wide">
        <div className="flex flex-col gap-1">
          <h1 className="font-semibold text-lg tracking-tight">
            Join Northstar Events
          </h1>
          <p className="text-muted-foreground text-sm">
            Mara invited you to collaborate as an Operations Manager.
          </p>
        </div>
        <FieldGroup className="mt-6">
          <Field>
            <FieldLabel htmlFor="name">Full name</FieldLabel>
            <Input id="name" placeholder="Your name" />
          </Field>
          <div className="flex gap-2">
            <Button className="flex-1">Accept invite</Button>
            <Button variant="outline">Decline</Button>
          </div>
        </FieldGroup>
      </AuthCard>
    </AuthLayout>
  ),
};
