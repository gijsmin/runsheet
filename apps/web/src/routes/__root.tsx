/// <reference types="vite/client" />
import {
  createRootRoute,
  HeadContent,
  Scripts,
  useRouterState,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import { CookieConsentBar } from "@/components/site/CookieConsentBar";
import { NotFoundPage } from "@/components/site/NotFoundPage";
import { SITE } from "@/config/site";
import { createGoogleTagManagerBootstrapScript } from "@/lib/gtm";
import { localeFromPathname } from "@/lib/i18n";
import { organizationJsonLd, webSiteJsonLd } from "@/lib/json-ld";
import appCss from "@/styles.css?url";

export const Route = createRootRoute({
  head: () => {
    const gtmBootstrap = createGoogleTagManagerBootstrapScript(SITE.gtmId, {
      cookieConsentEnabled: SITE.cookieConsentEnabled,
    });

    return {
      meta: [
        { charSet: "utf-8" },
        {
          name: "viewport",
          content: "width=device-width, initial-scale=1, viewport-fit=cover",
        },
        { name: "theme-color", content: "#5B5BD6" },
        { name: "apple-mobile-web-app-title", content: "Runsheet" },
      ],
      links: [
        { rel: "stylesheet", href: appCss },
        {
          rel: "icon",
          type: "image/png",
          href: "/favicon-96x96.png",
          sizes: "96x96",
        },
        { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
        { rel: "shortcut icon", href: "/favicon.ico" },
        {
          rel: "apple-touch-icon",
          sizes: "180x180",
          href: "/apple-touch-icon.png",
        },
        { rel: "manifest", href: "/site.webmanifest" },
      ],
      scripts: [
        ...(gtmBootstrap
          ? [{ type: "text/javascript", children: gtmBootstrap }]
          : []),
        {
          type: "application/ld+json",
          children: JSON.stringify(organizationJsonLd()),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify(webSiteJsonLd()),
        },
      ],
    };
  },
  notFoundComponent: NotFoundRoute,
  shellComponent: RootDocument,
});

/** Runtime 404 for unmatched routes — locale taken from the attempted path. */
function NotFoundRoute() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  return <NotFoundPage locale={localeFromPathname(pathname)} />;
}

function RootDocument({ children }: { children: ReactNode }) {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const locale = localeFromPathname(pathname);
  const isStatic404 = pathname === "/404";
  return (
    <html lang={locale}>
      <head>
        <HeadContent />
      </head>
      <body className="min-h-dvh bg-bg font-sans text-foreground antialiased">
        {children}
        {isStatic404 ? null : (
          <>
            <CookieConsentBar
              cookieConsentEnabled={SITE.cookieConsentEnabled}
              gtmId={SITE.gtmId}
              locale={locale}
            />
            <Scripts />
          </>
        )}
      </body>
    </html>
  );
}
