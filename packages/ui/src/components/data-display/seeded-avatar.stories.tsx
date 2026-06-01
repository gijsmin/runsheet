import type { Meta, StoryObj } from "@storybook/react-vite";
import { SeededAvatar } from "./seeded-avatar";

const demoImage = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#5E6AD2"/><circle cx="40" cy="32" r="16" fill="#fff" opacity=".9"/><path d="M14 70c4-17 16-26 26-26s22 9 26 26" fill="#fff" opacity=".9"/></svg>',
)}`;

const meta = {
  title: "UI/Data Display/SeededAvatar",
  component: SeededAvatar,
  args: {
    name: "Northstar Events",
    seed: "workspace_northstar",
  },
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof SeededAvatar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FallbackInitials: Story = {};

export const WithImage: Story = {
  args: {
    name: "Admin User",
    seed: "usr_admin",
    imageUrl: demoImage,
  },
};

export const SquareWorkspace: Story = {
  args: {
    className: "rounded-md",
    name: "Northstar Events",
    seed: "workspace_northstar",
  },
};

export const Sizes: Story = {
  render: (args) => (
    <div className="flex items-center gap-3">
      {(["xs", "sm", "default", "lg", "xl"] as const).map((size) => (
        <SeededAvatar
          {...args}
          key={size}
          size={size}
          name={`Size ${size}`}
          seed={`seeded-avatar-${size}`}
        />
      ))}
    </div>
  ),
};

export const LongName: Story = {
  args: {
    name: "International Accreditation Operations",
    seed: "long_avatar_name",
  },
};
