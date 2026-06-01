/// <reference types="vite/client" />
import { paraglideMiddleware } from "@runsheet/i18n2/server";
import handler from "@tanstack/react-start/server-entry";

/**
 * Custom server entry. Wrapping the default TanStack Start handler in
 * `paraglideMiddleware` resolves the request locale from the URL and runs the render
 * inside an AsyncLocalStorage context, so `getLocale()` — and every bare `m.*()` call —
 * returns the correct locale per request. This runs during static prerender (the
 * preview server loads this built entry), giving each prerendered page its locale
 * without threading `{ locale }` through every message call.
 *
 * The original `request` is passed through (not the middleware's delocalized copy):
 * `/nl` is a real route here, so TanStack Router resolves it directly and we avoid a
 * redirect loop.
 */
export default {
  fetch(request: Request): Promise<Response> {
    return paraglideMiddleware(request, () => handler.fetch(request));
  },
};
