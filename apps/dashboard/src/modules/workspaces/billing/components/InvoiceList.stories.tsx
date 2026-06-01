import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { AppError } from "@/lib/app-error";
import type { InvoiceRecord } from "@/modules/workspaces/billing/api/use-workspace-billing-invoices";
import { InvoiceList } from "@/modules/workspaces/billing/components/invoice-list";

const createInvoice = (
  overrides: Partial<InvoiceRecord> = {},
): InvoiceRecord => ({
  id: "in_001",
  amountDueCents: 2900,
  currency: "eur",
  status: "paid",
  createdAt: "2026-05-01T12:00:00.000Z",
  hostedInvoiceUrl: "https://billing.example.invalid/invoices/in_001",
  invoicePdfUrl: "https://billing.example.invalid/invoices/in_001.pdf",
  ...overrides,
});

const meta = {
  title: "Dashboard/Billing/InvoiceList",
  component: InvoiceList,
  args: {
    invoices: [
      createInvoice(),
      createInvoice({
        id: "in_002",
        amountDueCents: 9900,
        status: "open",
        createdAt: "2026-04-01T12:00:00.000Z",
        hostedInvoiceUrl: null,
      }),
      createInvoice({
        id: "in_003",
        amountDueCents: 0,
        status: "uncollectible",
        createdAt: "2026-03-01T12:00:00.000Z",
        invoicePdfUrl: null,
      }),
    ],
    fetching: false,
    hasNextPage: false,
    error: null,
    onLoadMore: fn(),
    onRetry: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(42rem,calc(100vw-2rem))] rounded-lg border border-border-1 bg-surface">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof InvoiceList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Empty: Story = {
  args: {
    invoices: [],
  },
};

export const Loading: Story = {
  args: {
    invoices: [],
    fetching: true,
  },
};

export const WithPagination: Story = {
  args: {
    hasNextPage: true,
  },
};

export const ErrorState: Story = {
  args: {
    invoices: [],
    error: new AppError({
      code: "NETWORK_ERROR",
      message: "Network request failed",
    }),
  },
};
