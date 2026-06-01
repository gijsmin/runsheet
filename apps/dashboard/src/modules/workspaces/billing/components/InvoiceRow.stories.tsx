import type { Meta, StoryObj } from "@storybook/react-vite";
import type { InvoiceRecord } from "@/modules/workspaces/billing/api/use-workspace-billing-invoices";
import { InvoiceRow } from "@/modules/workspaces/billing/components/invoice-row";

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

const meta = {
  title: "Dashboard/Billing/InvoiceRow",
  component: InvoiceRow,
  args: {
    invoice: createInvoice(),
  },
  decorators: [
    (Story) => (
      <ul className="w-[min(42rem,calc(100vw-2rem))] rounded-lg border border-border-1 bg-surface">
        <Story />
      </ul>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof InvoiceRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Paid: Story = {};

export const Open: Story = {
  args: {
    invoice: createInvoice({
      status: "open",
      hostedInvoiceUrl: null,
    }),
  },
};

export const Void: Story = {
  args: {
    invoice: createInvoice({
      status: "void",
      amountDueCents: 0,
      invoicePdfUrl: null,
    }),
  },
};

export const Uncollectible: Story = {
  args: {
    invoice: createInvoice({
      status: "uncollectible",
      hostedInvoiceUrl: null,
      invoicePdfUrl: null,
    }),
  },
};

export const WithoutLinks: Story = {
  args: {
    invoice: createInvoice({
      hostedInvoiceUrl: null,
      invoicePdfUrl: null,
    }),
  },
};
