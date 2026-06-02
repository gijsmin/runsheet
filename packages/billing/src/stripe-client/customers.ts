import type Stripe from "stripe";
import { toRetrieveParams, toSdkOptions } from "./config";
import type { BillingStripeSdkGetter } from "./sdk";
import type {
  BillingStripeRequestOptions,
  BillingStripeRetrieveOptions,
  CreateBillingStripeCustomerInput,
} from "./types";

export const createStripeCustomerClient = (getSdk: BillingStripeSdkGetter) => ({
  retrieveCustomer: async (
    customerId: string,
    options?: BillingStripeRetrieveOptions,
  ): Promise<Stripe.Customer> => {
    const customer = await getSdk().customers.retrieve(
      customerId,
      toRetrieveParams(options),
    );
    if ("deleted" in customer && customer.deleted) {
      throw new Error("Stripe Customer is deleted");
    }
    return customer as Stripe.Customer;
  },

  createCustomer: async (
    input: CreateBillingStripeCustomerInput,
    options?: BillingStripeRequestOptions,
  ): Promise<{ id: string }> => {
    const customer = await getSdk().customers.create(
      {
        email: input.email,
        metadata: input.metadata,
      },
      toSdkOptions(options),
    );
    return { id: customer.id };
  },
});
