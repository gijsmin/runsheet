import type { FastifyPluginAsync } from "fastify";
import type { AppContext } from "@/app/app-context";
import { csrfRoute } from "./routes/csrf";
import { googleOAuthCallbackRoute } from "./routes/google-oauth-callback";
import { googleOAuthStartRoute } from "./routes/google-oauth-start";
import { logoutRoute } from "./routes/logout";
import { mobileLoginRoute } from "./routes/mobile-login";
import { mobileLogoutRoute } from "./routes/mobile-logout";
import { mobileRefreshRoute } from "./routes/mobile-refresh";
import { refreshRoute } from "./routes/refresh";

export type AuthRoutesOptions = {
  appContext: AppContext;
};

export const authRoutes: FastifyPluginAsync<AuthRoutesOptions> = async (
  app,
  { appContext },
) => {
  await app.register(csrfRoute, { appContext });
  await app.register(refreshRoute, { appContext });
  await app.register(logoutRoute, { appContext });
  await app.register(mobileLoginRoute, { appContext });
  await app.register(mobileRefreshRoute, { appContext });
  await app.register(mobileLogoutRoute, { appContext });
  await app.register(googleOAuthStartRoute, { appContext });
  await app.register(googleOAuthCallbackRoute, { appContext });
};
