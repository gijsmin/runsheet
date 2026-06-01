import type { FastifyPluginAsync } from "fastify";
import type { AppContext } from "@/app/app-context";
import { registerInternalEmailRoutes } from "./routes/internal-email-routes";
import { registerUnsubscribeRoute } from "./routes/unsubscribe";

export type RegisterEmailRoutesOptions = {
  appContext: AppContext;
};

/** Registers public email-related HTTP endpoints. */
export const emailRoutes: FastifyPluginAsync<
  RegisterEmailRoutesOptions
> = async (app, { appContext }) => {
  await app.register(registerUnsubscribeRoute, { appContext });
  await app.register(registerInternalEmailRoutes, { appContext });
};
