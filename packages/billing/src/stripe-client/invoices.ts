import type Stripe from "stripe";
import type { BillingStripeSdkGetter } from "./sdk";
import type {
  BillingStripeInvoice,
  ListBillingStripeInvoicesInput,
} from "./types";

export const createStripeInvoiceClient = (getSdk: BillingStripeSdkGetter) => ({
  listInvoices: async (
    input: ListBillingStripeInvoicesInput,
  ): Promise<BillingStripeInvoice[]> => {
    const page = await getSdk().invoices.list({
      customer: input.customerId,
      limit: input.limit,
      ...(input.startingAfter ? { starting_after: input.startingAfter } : {}),
    });
    return page.data.map(toBillingStripeInvoice);
  },
});

const toBillingStripeInvoice = (
  invoice: Stripe.Invoice,
): BillingStripeInvoice => ({
  stripeInvoiceId: invoice.id,
  amountDueCents: invoice.amount_due,
  currency: invoice.currency.toLowerCase(),
  status: invoice.status ?? "unknown",
  createdAt: new Date(invoice.created * 1000),
  hostedInvoiceUrl: invoice.hosted_invoice_url ?? null,
  invoicePdfUrl: invoice.invoice_pdf ?? null,
});
