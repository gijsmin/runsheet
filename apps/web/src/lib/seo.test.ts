import { describe, expect, it } from "vitest";
import { SITE } from "@/config/site";
import { buildSeo } from "./seo";

type Meta = ReturnType<typeof buildSeo>["meta"];
type Links = ReturnType<typeof buildSeo>["links"];

const title = (meta: Meta): string | undefined => {
  for (const m of meta) if ("title" in m) return m.title;
  return undefined;
};
const named = (meta: Meta, name: string): string | undefined => {
  for (const m of meta) if ("name" in m && m.name === name) return m.content;
  return undefined;
};
const prop = (meta: Meta, property: string): string | undefined => {
  for (const m of meta)
    if ("property" in m && m.property === property) return m.content;
  return undefined;
};
const hreflang = (links: Links, lang: string): string | undefined =>
  links.find((l) => l.rel === "alternate" && l.hrefLang === lang)?.href;
const canonical = (links: Links): string | undefined =>
  links.find((l) => l.rel === "canonical")?.href;

describe("buildSeo", () => {
  it("builds a localized English home head", () => {
    const { meta, links } = buildSeo({ locale: "en" });
    expect(title(meta)).toContain("Runsheet");
    expect(canonical(links)).toBe(`${SITE.url}/`);
    expect(prop(meta, "og:locale")).toBe("en_US");
    expect(prop(meta, "og:locale:alternate")).toBe("nl_NL");
    expect(named(meta, "twitter:card")).toBe("summary_large_image");
    expect(named(meta, "robots")).toBe("index, follow");
    expect(prop(meta, "og:image:alt")).toBeTruthy();
  });

  it("builds the Dutch home head with the /nl canonical", () => {
    const { meta, links } = buildSeo({ locale: "nl" });
    expect(canonical(links)).toBe(`${SITE.url}/nl`);
    expect(prop(meta, "og:locale")).toBe("nl_NL");
  });

  it("emits en/nl/x-default hreflang alternates by default", () => {
    const { links } = buildSeo({ locale: "en" });
    expect(hreflang(links, "en")).toBe(`${SITE.url}/`);
    expect(hreflang(links, "nl")).toBe(`${SITE.url}/nl`);
    expect(hreflang(links, "x-default")).toBe(`${SITE.url}/`);
  });

  it("honors robots overrides and drops alternates (404 page)", () => {
    const { meta, links } = buildSeo({
      locale: "en",
      path: "/404",
      robots: "noindex, follow",
      alternates: false,
    });
    expect(named(meta, "robots")).toBe("noindex, follow");
    expect(canonical(links)).toBe(`${SITE.url}/404`);
    expect(links.some((l) => l.rel === "alternate")).toBe(false);
  });

  it("keeps canonical URLs free of query params", () => {
    const { links } = buildSeo({ locale: "en", path: "/" });
    expect(canonical(links)).not.toContain("?");
  });

  it("emits localized privacy page alternates", () => {
    const { links } = buildSeo({
      locale: "en",
      path: "/privacy",
      alternatePaths: {
        en: "/privacy",
        nl: "/nl/privacy",
      },
    });

    expect(canonical(links)).toBe(`${SITE.url}/privacy`);
    expect(hreflang(links, "en")).toBe(`${SITE.url}/privacy`);
    expect(hreflang(links, "nl")).toBe(`${SITE.url}/nl/privacy`);
    expect(hreflang(links, "x-default")).toBe(`${SITE.url}/privacy`);
  });
});
