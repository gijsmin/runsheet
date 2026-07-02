import type { FastifyPluginAsync } from "fastify";
import type { AppContext } from "@/app/app-context";
import { registerBriefingResolveRoute } from "./routes/resolve";

export type RegisterBriefingRoutesOptions = { appContext: AppContext };

/** Public briefing surface routes mounted by `registerHttpRoutes`. */
export const briefingRoutes: FastifyPluginAsync<
  RegisterBriefingRoutesOptions
> = async (app, { appContext }) => {
  await app.register(registerBriefingResolveRoute, { appContext });
};
