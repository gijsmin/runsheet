import type { Meta, StoryObj } from "@storybook/react-vite";
import { ButtonLink } from "@/components/routing/button-link";

const meta = {
  title: "Dashboard/Routing/ButtonLink",
  component: ButtonLink,
  args: {
    children: "Open billing settings",
    variant: "default",
    size: "lg",
  },
  render: (args) => (
    <ButtonLink
      {...args}
      to="/$workspaceSlug/settings/billing"
      params={{ workspaceSlug: "demo" }}
    />
  ),
  parameters: {
    layout: "centered",
    app: {
      route: "/demo/settings/billing",
    },
  },
} satisfies Meta<typeof ButtonLink>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Outline: Story = {
  args: {
    children: "Back to workspace",
    variant: "outline",
  },
};

export const Small: Story = {
  args: {
    children: "Upgrade",
    size: "sm",
  },
};
