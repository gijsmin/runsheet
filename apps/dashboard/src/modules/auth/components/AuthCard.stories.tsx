import { Button } from "@runsheet/ui/components/ui/button";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AuthCard } from "@/modules/auth/components/auth-card";
import { AuthFooter } from "@/modules/auth/components/auth-footer";
import { FormDivider } from "@/modules/auth/components/form-divider";
import { RunsheetMark } from "@/modules/auth/components/runsheet-mark";

const CardPreview = ({ size }: { size: "md" | "wide" }) => (
  <AuthCard dataRoute="storybook-auth-card" size={size}>
    <RunsheetMark className="mb-5 hidden sm:inline-flex" />
    <h1 className="text-2xl font-semibold leading-heading tracking-display text-foreground sm:text-heading">
      Welcome back
    </h1>
    <p className="mt-2 mb-5 text-sm leading-body text-text-3">
      Sign in to manage guest lists, accreditation, and event operations.
    </p>
    <Button type="button" size="lg" className="w-full">
      Continue
    </Button>
    <FormDivider label="or" />
    <Button type="button" variant="outline" size="lg" className="w-full">
      Continue with Google
    </Button>
    <AuthFooter>
      <p className="text-center">Need access? Ask your workspace owner.</p>
    </AuthFooter>
  </AuthCard>
);

const meta = {
  title: "Dashboard/Auth/AuthCard",
  component: CardPreview,
  args: {
    size: "md",
  },
  decorators: [
    (Story) => (
      <div className="min-h-[34rem] w-[min(42rem,calc(100vw-2rem))] bg-background px-6 py-10 sm:flex sm:items-center sm:justify-center">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof CardPreview>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Medium: Story = {};

export const Wide: Story = {
  args: {
    size: "wide",
  },
};
