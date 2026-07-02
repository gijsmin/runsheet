import { translate } from "@runsheet/i18n";
import type { FastifyPluginAsync } from "fastify";
import type { AppContext } from "@/app/app-context";
import { env } from "@/app/config";
import { applyUnsubscribeToken } from "../unsubscribe/apply";

export type RegisterUnsubscribeRouteOptions = {
  appContext: AppContext;
};

type UnsubscribeTokenCarrier = {
  token?: unknown;
};

/** Registers the public email unsubscribe confirmation and submit endpoints. */
export const registerUnsubscribeRoute: FastifyPluginAsync<
  RegisterUnsubscribeRouteOptions
> = async (app, { appContext }) => {
  const rateLimit = app.createRateLimit({
    max: 60,
    timeWindow: 60 * 60_000,
  });

  app.get<{ Querystring: UnsubscribeTokenCarrier }>(
    "/email/unsubscribe",
    async (request, reply) => {
      const result = await rateLimit(request);
      if (!result.isAllowed && result.isExceeded) {
        return reply.code(429).type("text/html").send(renderPage("failure"));
      }

      const token = readToken(request.query);
      if (!token) {
        return reply.type("text/html").send(renderPage("failure"));
      }

      return reply.type("text/html").send(renderPage("confirm", token));
    },
  );

  app.post<{
    Body: UnsubscribeTokenCarrier;
    Querystring: UnsubscribeTokenCarrier;
  }>("/email/unsubscribe", async (request, reply) => {
    const result = await rateLimit(request);
    if (!result.isAllowed && result.isExceeded) {
      return reply.code(429).type("text/html").send(renderPage("failure"));
    }

    const token = readToken(request.query) ?? readToken(request.body);
    if (!token) {
      return reply.type("text/html").send(renderPage("failure"));
    }

    const outcome = await applyUnsubscribeToken(appContext.repos, {
      token,
      secret: env.email.unsubscribeTokenSecret,
    });
    return reply
      .type("text/html")
      .send(renderPage(outcome.status === "disabled" ? "success" : "failure"));
  });
};

const readToken = (value: unknown): string | null => {
  if (!isTokenCarrier(value)) return null;
  const token = value.token;
  return typeof token === "string" && token.trim().length > 0 ? token : null;
};

const isTokenCarrier = (value: unknown): value is UnsubscribeTokenCarrier =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const renderPage = (
  status: "confirm" | "success" | "failure",
  token?: string,
): string => {
  const keys = UNSUBSCRIBE_PAGE_KEYS[status];
  const title = translate(keys.title);
  const body = translate(keys.body);
  const form =
    status === "confirm" && token
      ? `<form method="post" action="/email/unsubscribe?token=${escapeHtml(
          encodeURIComponent(token),
        )}">
        <button type="submit">${escapeHtml(translate(keys.cta))}</button>
      </form>`
      : "";
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>
  </head>
  <body>
    <main>
      <h1>${title}</h1>
      <p>${body}</p>
      ${form}
    </main>
  </body>
</html>`;
};

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const UNSUBSCRIBE_PAGE_KEYS = {
  confirm: {
    title: "email.unsubscribe.confirm.title",
    body: "email.unsubscribe.confirm.body",
    cta: "email.unsubscribe.confirm.cta",
  },
  success: {
    title: "email.unsubscribe.success.title",
    body: "email.unsubscribe.success.body",
    cta: "email.unsubscribe.confirm.cta",
  },
  failure: {
    title: "email.unsubscribe.failure.title",
    body: "email.unsubscribe.failure.body",
    cta: "email.unsubscribe.confirm.cta",
  },
} as const;
