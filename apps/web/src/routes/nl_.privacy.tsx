import { m } from "@runsheet/i18n2/messages";
import { createFileRoute } from "@tanstack/react-router";
import { PrivacyPage } from "@/components/site/PrivacyPage";
import { buildSeo } from "@/lib/seo";

export const Route = createFileRoute("/nl_/privacy")({
  head: () => {
    const seo = buildSeo({
      locale: "nl",
      path: "/nl/privacy",
      title: m.seo_privacy_title({}, { locale: "nl" }),
      description: m.seo_privacy_description({}, { locale: "nl" }),
      alternatePaths: {
        en: "/privacy",
        nl: "/nl/privacy",
      },
    });

    return {
      meta: seo.meta,
      links: seo.links,
    };
  },
  component: DutchPrivacyRoute,
});

function DutchPrivacyRoute() {
  return <PrivacyPage locale="nl" />;
}
