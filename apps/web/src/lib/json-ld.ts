import { m } from "@runsheet/i18n2/messages";
import { SITE } from "@/config/site";
import type { Locale } from "@/lib/i18n";

type JsonLd = Record<string, unknown>;

const absolute = (path: string): string => new URL(path, SITE.url).toString();

/** schema.org Organization — site-wide brand context. */
export function organizationJsonLd(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE.name,
    url: SITE.url,
    logo: absolute("/favicon.svg"),
  };
}

/** schema.org WebSite — bilingual marketing site. */
export function webSiteJsonLd(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    url: SITE.url,
    inLanguage: ["en", "nl"],
  };
}

/**
 * schema.org SoftwareApplication — what Runsheet is. Intentionally free of
 * ratings/price/availability claims (none are real yet).
 */
export function softwareApplicationJsonLd(locale: Locale): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE.name,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: SITE.url,
    inLanguage: locale,
    description: m.seo_web_description({}, { locale }),
  };
}
