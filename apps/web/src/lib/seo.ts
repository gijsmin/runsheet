import { m } from "@runsheet/i18n2/messages";
import { SITE } from "@/config/site";
import { type Locale, localeHref, ogLocale } from "@/lib/i18n";

type MetaTag =
  | { title: string }
  | { charSet: string }
  | { name: string; content: string }
  | { property: string; content: string };

type LinkTag = { rel: string; href: string; hrefLang?: string };

const absolute = (path: string): string => new URL(path, SITE.url).toString();

export type SeoInput = {
  /** Page locale — drives title/description defaults, og:locale and the canonical home. */
  locale: Locale;
  /** Root-relative path (drives canonical). Defaults to the locale home (`/` or `/nl`). */
  path?: string;
  /** Title override; defaults to the localized `seo_web_title`. */
  title?: string;
  /** Description override; defaults to the localized `seo_web_description`. */
  description?: string;
  /** Open Graph image path or absolute URL; defaults to `SITE.ogImage`. */
  image?: string;
  /** Open Graph image alt; defaults to the localized `seo_og_image_alt`. */
  imageAlt?: string;
  /** robots override, e.g. "noindex, follow" for the 404 page. */
  robots?: string;
  /** Emit hreflang alternates (off for the 404 page). */
  alternates?: boolean;
  /** Localized alternate paths for non-home pages. Defaults to the localized homes. */
  alternatePaths?: Partial<Record<Locale, string>>;
  type?: "website" | "article";
};

/**
 * Build TanStack `head()` meta + links for a localized page: title, description,
 * robots, canonical, hreflang alternates, Open Graph and Twitter card. Canonical and
 * alternate URLs are path-only — they never carry query/UTM params. Page-specific
 * overrides (for example the 404 page) can still opt out of indexing explicitly.
 */
export function buildSeo(input: SeoInput): {
  meta: MetaTag[];
  links: LinkTag[];
} {
  const { locale } = input;
  const altLocale: Locale = locale === "en" ? "nl" : "en";

  const path = input.path ?? localeHref(locale);
  const canonical = absolute(path);
  const title = input.title ?? m.seo_web_title({}, { locale });
  const description =
    input.description ?? m.seo_web_description({}, { locale });
  const image = absolute(input.image ?? SITE.ogImage);
  const imageAlt = input.imageAlt ?? m.seo_og_image_alt({}, { locale });
  const robots = input.robots ?? "index, follow";

  const meta: MetaTag[] = [
    { title },
    { name: "description", content: description },
    { name: "robots", content: robots },
    { property: "og:type", content: input.type ?? "website" },
    { property: "og:site_name", content: SITE.name },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: canonical },
    { property: "og:image", content: image },
    { property: "og:image:alt", content: imageAlt },
    { property: "og:locale", content: ogLocale[locale] },
    { property: "og:locale:alternate", content: ogLocale[altLocale] },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: image },
    { name: "twitter:image:alt", content: imageAlt },
  ];

  const links: LinkTag[] = [{ rel: "canonical", href: canonical }];
  if (input.alternates ?? true) {
    const alternatePaths = {
      en: input.alternatePaths?.en ?? "/",
      nl: input.alternatePaths?.nl ?? "/nl",
    } satisfies Record<Locale, string>;
    links.push(
      { rel: "alternate", hrefLang: "en", href: absolute(alternatePaths.en) },
      { rel: "alternate", hrefLang: "nl", href: absolute(alternatePaths.nl) },
      {
        rel: "alternate",
        hrefLang: "x-default",
        href: absolute(alternatePaths.en),
      },
    );
  }

  return { meta, links };
}
