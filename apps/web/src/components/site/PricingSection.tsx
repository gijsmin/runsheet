import { m } from "@runsheet/i18n2/messages";
import { Badge } from "@/components/site/Badge";
import { FadeIn } from "@/components/site/FadeIn";
import { PricingCard } from "@/components/site/PricingCard";
import { pricingCards } from "@/lib/site-content";

export function PricingSection() {
  const featuredLabel = m.web_pricing_featured_label();
  return (
    <section id="pricing" className="border-b border-border-1">
      <div className="mx-auto max-w-3xl px-5 py-16 text-center sm:px-8 lg:py-24">
        <FadeIn>
          <Badge>{m.web_pricing_badge()}</Badge>
          <h2 className="mt-4 text-balance text-[clamp(24px,3.6vw,34px)] font-semibold leading-[1.12] tracking-[-0.022em]">
            {m.web_pricing_heading()}
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-pretty text-[16px] leading-relaxed text-text-2">
            {m.web_pricing_body()}
          </p>
          <div className="mt-9 grid gap-3 text-left sm:grid-cols-3">
            {pricingCards.map((card) => {
              const name = card.name();
              return (
                <PricingCard
                  key={name}
                  name={name}
                  blurb={card.blurb()}
                  featured={card.featured}
                  featuredLabel={featuredLabel}
                />
              );
            })}
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
