import { m } from "@runsheet/i18n2/messages";
import { createFileRoute } from "@tanstack/react-router";
import { NotFoundPage } from "@/components/site/NotFoundPage";
import { buildSeo } from "@/lib/seo";

/**
 * Prerendered English 404 page. Written to `dist/client/404.html` (see vite.config.ts
 * `pages`) so static hosting serves a branded not-found with a real 404 status.
 */
export const Route = createFileRoute("/404")({
  head: () => {
    const seo = buildSeo({
      locale: "en",
      path: "/404",
      title: m.seo_not_found_title({}, { locale: "en" }),
      description: m.seo_not_found_description({}, { locale: "en" }),
      robots: "noindex, follow",
      alternates: false,
    });
    return { meta: seo.meta, links: seo.links };
  },
  component: NotFoundRoute,
});

function NotFoundRoute() {
  return <NotFoundPage locale="en" />;
}
