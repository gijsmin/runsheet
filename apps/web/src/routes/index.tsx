import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonPage } from "@/components/site/ComingSoonPage";
import { softwareApplicationJsonLd } from "@/lib/json-ld";
import { buildSeo } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => {
    const seo = buildSeo({ locale: "en" });
    return {
      meta: seo.meta,
      links: seo.links,
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify(softwareApplicationJsonLd("en")),
        },
      ],
    };
  },
  component: HomeRoute,
});

function HomeRoute() {
  return <ComingSoonPage locale="en" />;
}
