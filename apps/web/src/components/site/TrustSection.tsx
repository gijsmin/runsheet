import { m } from "@runsheet/i18n2/messages";
import { Badge } from "@/components/site/Badge";
import { TRUST_GLOW } from "@/components/site/backgrounds";
import { FadeIn } from "@/components/site/FadeIn";
import { trustPills } from "@/lib/site-content";

export function TrustSection() {
  return (
    <section className="relative overflow-hidden bg-foreground text-primary-foreground">
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: TRUST_GLOW }}
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-3xl px-5 py-16 text-center sm:px-8 lg:py-24">
        <FadeIn>
          <Badge tone="dark">{m.web_trust_badge()}</Badge>
          <h2 className="mt-5 text-balance text-[clamp(26px,4vw,38px)] font-semibold leading-[1.12] tracking-[-0.024em]">
            {m.web_trust_heading()}
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-pretty text-[16px] leading-relaxed text-primary-foreground/65">
            {m.web_trust_body()}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
            {trustPills.map((pill) => {
              const label = pill();
              return (
                <span
                  key={label}
                  className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/12 bg-primary-foreground/[0.05] px-3.5 py-1.5 text-[13px] text-primary-foreground/80"
                >
                  <span
                    className="size-1.5 rounded-full bg-brand"
                    aria-hidden="true"
                  />
                  {label}
                </span>
              );
            })}
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
