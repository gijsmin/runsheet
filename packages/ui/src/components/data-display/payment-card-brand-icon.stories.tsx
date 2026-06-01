import type { Meta, StoryObj } from "@storybook/react-vite";
import { PaymentCardBrandIcon } from "./payment-card-brand-icon";

const meta = {
  title: "UI/Data Display/PaymentCardBrandIcon",
  component: PaymentCardBrandIcon,
  args: {
    brand: "visa",
    alt: "Visa",
  },
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof PaymentCardBrandIcon>;

export default meta;

type Story = StoryObj<typeof meta>;

export const KnownBrand: Story = {};

export const AliasBrand: Story = {
  args: {
    brand: "american-express",
    alt: "American Express",
  },
};

export const UnknownBrand: Story = {
  args: {
    brand: "private-label",
    alt: "Payment card",
  },
};

export const Decorative: Story = {
  args: {
    brand: "mastercard",
    alt: undefined,
    decorative: true,
  },
};

export const CustomBasePath: Story = {
  args: {
    brand: "visa",
    alt: "Visa",
    basePath: "/icons/cards/",
  },
};
