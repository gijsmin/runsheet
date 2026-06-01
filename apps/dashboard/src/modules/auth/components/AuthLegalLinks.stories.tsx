import type { Meta, StoryObj } from "@storybook/react-vite";
import { AuthLegalLinks } from "@/modules/auth/components/auth-legal-links";

const meta = {
  title: "Dashboard/Auth/AuthLegalLinks",
  component: AuthLegalLinks,
  decorators: [
    (Story) => (
      <div className="w-[min(24rem,calc(100vw-2rem))] rounded-lg border bg-background p-6">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof AuthLegalLinks>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
