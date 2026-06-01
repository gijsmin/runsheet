import { m } from "@runsheet/i18n2/messages";
import { Badge } from "@/components/site/Badge";
import { FadeIn } from "@/components/site/FadeIn";
import { FeatureCard } from "@/components/site/FeatureCard";
import { featureItems } from "@/lib/site-content";

export function FeaturesSection() {
  return (
    <section id="workspace" className="border-y border-border-1 bg-sb-bg">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <FadeIn className="max-w-2xl">
          <Badge>{m.web_features_badge()}</Badge>
          <h2 className="mt-4 text-balance text-[clamp(26px,4vw,38px)] font-semibold leading-[1.1] tracking-[-0.024em]">
            {m.web_features_heading()}
          </h2>
          <p className="mt-3 text-pretty text-[16px] leading-relaxed text-text-2">
            {m.web_features_body()}
          </p>
        </FadeIn>

        <FadeIn className="mt-12 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {featureItems.map((item, index) => {
            const title = item.title();
            return (
              <FeatureCard
                key={title}
                index={index}
                title={title}
                body={item.body()}
                icon={item.Icon}
              />
            );
          })}
        </FadeIn>
      </div>
    </section>
  );
}
