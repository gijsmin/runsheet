import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
  getAvatarInitials,
} from "./avatar";

const meta = {
  title: "UI/Primitives/Avatar",
  component: Avatar,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Avatar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WithImage: Story = {
  render: () => (
    <Avatar>
      <AvatarImage src="https://i.pravatar.cc/80" alt="Priya Natarajan" />
      <AvatarFallback>{getAvatarInitials("Priya Natarajan")}</AvatarFallback>
    </Avatar>
  ),
};

export const InitialsFallback: Story = {
  render: () => (
    <Avatar>
      <AvatarFallback>{getAvatarInitials("Marcus Bell")}</AvatarFallback>
    </Avatar>
  ),
};

export const WithStatusBadge: Story = {
  render: () => (
    <Avatar>
      <AvatarImage src="https://i.pravatar.cc/80?img=12" alt="Lena Fischer" />
      <AvatarFallback>{getAvatarInitials("Lena Fischer")}</AvatarFallback>
      <AvatarBadge className="bg-status-green" />
    </Avatar>
  ),
};

export const Group: Story = {
  render: () => (
    <AvatarGroup>
      <Avatar>
        <AvatarImage src="https://i.pravatar.cc/80?img=5" alt="Sofia Romano" />
        <AvatarFallback>{getAvatarInitials("Sofia Romano")}</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarImage src="https://i.pravatar.cc/80?img=8" alt="Daniel Okoro" />
        <AvatarFallback>{getAvatarInitials("Daniel Okoro")}</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>{getAvatarInitials("Hana Kim")}</AvatarFallback>
      </Avatar>
      <AvatarGroupCount>+4</AvatarGroupCount>
    </AvatarGroup>
  ),
};
