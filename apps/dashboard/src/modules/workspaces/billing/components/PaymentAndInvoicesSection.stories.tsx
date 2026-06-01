import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { AppError } from "@/lib/app-error";
import type { InvoiceRecord } from "@/modules/workspaces/billing/api/use-workspace-billing-invoices";
import { PaymentAndInvoicesSection } from "@/modules/workspaces/billing/components/payment-and-invoices-section";

const createInvoice = (
  overrides: Partial<InvoiceRecord> = {},
): InvoiceRecord => ({
  id: "in_001",
  amountDueCents: 9_900,
  currency: "eur",
  status: "paid",
  createdAt: "2026-05-01T12:00:00.000Z",
  hostedInvoiceUrl: "https://billing.example.invalid/invoices/in_001",
  invoicePdfUrl: "https://billing.example.invalid/invoices/in_001.pdf",
  ...overrides,
});

const invoices = [
  createInvoice(),
  createInvoice({
    id: "in_002",
    amountDueCents: 7_900,
    status: "open",
    createdAt: "2026-04-01T12:00:00.000Z",
    invoicePdfUrl: null,
  }),
];

const meta = {
  title: "Dashboard/Billing/PaymentAndInvoicesSection",
  component: PaymentAndInvoicesSection,
  args: {
    planKey: "PRO",
    workspaceSlug: "demo",
    canViewInvoices: true,
    invoices,
    fetching: false,
    hasNextPage: false,
    error: null,
    onLoadMore: fn(),
    onRetry: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(54rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof PaymentAndInvoicesSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WithInvoices: Story = {};

export const FreePlanNoHistory: Story = {
  args: {
    planKey: "FREE",
    invoices: [],
  },
  parameters: {
    app: {
      route: "/demo/settings/billing",
    },
  },
};

export const NoInvoices: Story = {
  args: {
    invoices: [],
  },
};

export const LoadingInvoices: Story = {
  args: {
    invoices: [],
    fetching: true,
  },
};

export const InvoiceError: Story = {
  args: {
    invoices: [],
    error: new AppError({
      code: "NETWORK_ERROR",
      message: "Network request failed",
    }),
  },
};

export const ReadOnlyNoInvoiceAccess: Story = {
  args: {
    canViewInvoices: false,
    invoices: [],
  },
};
