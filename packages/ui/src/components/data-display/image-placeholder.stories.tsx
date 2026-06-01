import type { Meta, StoryObj } from "@storybook/react-vite";
import { ImagePlaceholder } from "./image-placeholder";

const meta = {
  title: "UI/Data Display/ImagePlaceholder",
  component: ImagePlaceholder,
  args: {
    seed: "spring-gala-2026",
    "aria-label": "Spring Gala placeholder",
    className: "size-28 rounded-lg",
  },
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof ImagePlaceholder>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Decorative: Story = {
  args: {
    "aria-label": undefined,
  },
};

export const WithChildren: Story = {
  render: (args) => (
    <ImagePlaceholder {...args}>
      <span className="text-sm font-semibold text-white/90">VIP</span>
    </ImagePlaceholder>
  ),
};

export const Wide: Story = {
  args: {
    seed: "wide-event-cover",
    className: "h-28 w-72 rounded-lg",
  },
};
