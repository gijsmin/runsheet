import type { FastifyPluginAsync } from "fastify";
import type { AppContext } from "@/app/app-context";
import { registerStripeWebhookRoute } from "./routes/webhook";

export type RegisterBillingRoutesOptions = {
  appContext: AppContext;
};

/** Registers billing-related HTTP endpoints. */
export const billingRoutes: FastifyPluginAsync<
  RegisterBillingRoutesOptions
> = async (app, { appContext }) => {
  await app.register(registerStripeWebhookRoute, { appContext });
};
