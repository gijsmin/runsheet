import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonPage } from "@/components/site/ComingSoonPage";
import { softwareApplicationJsonLd } from "@/lib/json-ld";
import { buildSeo } from "@/lib/seo";

export const Route = createFileRoute("/nl")({
  head: () => {
    const seo = buildSeo({ locale: "nl" });
    return {
      meta: seo.meta,
      links: seo.links,
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify(softwareApplicationJsonLd("nl")),
        },
      ],
    };
  },
  component: DutchRoute,
});

function DutchRoute() {
  return <ComingSoonPage locale="nl" />;
}
