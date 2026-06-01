import type { FastifyPluginAsync } from "fastify";
import type { AppContext } from "@/app/app-context";
import { readCsrfCookie, setCsrfCookie } from "../helpers/cookies";
import { generateCsrfToken } from "../helpers/tokens";

export type CsrfRouteOptions = {
  appContext: AppContext;
};

/** GET /auth/csrf — ensures the browser has a readable CSRF cookie before anonymous unsafe requests. */
export const csrfRoute: FastifyPluginAsync<CsrfRouteOptions> = async (app) => {
  app.get("/auth/csrf", async (request, reply) => {
    if (!readCsrfCookie(request)) {
      setCsrfCookie(reply, generateCsrfToken());
    }
    return reply.code(204).send();
  });
};
