import { m } from "@runsheet/i18n2/messages";
import { createFileRoute } from "@tanstack/react-router";
import { PrivacyPage } from "@/components/site/PrivacyPage";
import { buildSeo } from "@/lib/seo";

export const Route = createFileRoute("/privacy")({
  head: () => {
    const seo = buildSeo({
      locale: "en",
      path: "/privacy",
      title: m.seo_privacy_title({}, { locale: "en" }),
      description: m.seo_privacy_description({}, { locale: "en" }),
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
  component: PrivacyRoute,
});

function PrivacyRoute() {
  return <PrivacyPage locale="en" />;
}
