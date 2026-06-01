import { m } from "@runsheet/i18n2/messages";
import { Button } from "@runsheet/ui/components/ui/button";
import { Badge } from "@/components/site/Badge";
import { HERO_GLOW } from "@/components/site/backgrounds";
import { HeroDashboardMockup } from "@/components/site/HeroDashboardMockup";
import { ArrowIcon } from "@/components/site/icons";
import { EVENTS } from "@/lib/analytics";
import { audiences } from "@/lib/site-content";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-x-0 -top-px -z-10 h-[620px]"
        style={{ background: HERO_GLOW }}
        aria-hidden="true"
      />
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 lg:py-20">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14">
          <div className="min-w-0 max-w-xl">
            <Badge pulse>{m.web_hero_badge()}</Badge>
            <h1 className="mt-5 text-balance text-[clamp(34px,5.4vw,56px)] font-bold leading-[1.04] tracking-[-0.03em]">
              {m.web_hero_title_lead()}{" "}
              <span className="text-brand">{m.web_hero_title_accent()}</span>
            </h1>
            <p className="mt-5 max-w-lg text-pretty text-[clamp(16px,1.7vw,18.5px)] leading-relaxed text-text-2">
              {m.web_hero_body()}
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button
                nativeButton={false}
                render={
                  <a href="#early-access" data-event={EVENTS.earlyAccessClick}>
                    {m.common_cta_early_access()}
                    <ArrowIcon data-icon="inline-end" />
                  </a>
                }
                size="lg"
                className="shadow-lg"
              />
              <p className="max-w-[16rem] text-[13.5px] leading-snug text-text-2">
                {m.web_hero_cta_note()}
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-border-1 pt-6 text-[13px] text-text-3">
              <span className="label mr-1 text-[11px] text-text-2">
                {m.web_hero_built_for()}
              </span>
              {audiences.map((audience) => {
                const label = audience();
                return (
                  <span
                    key={label}
                    className="inline-flex h-6 items-center rounded-full border border-border-2 bg-surface px-2.5 text-[12.5px] font-medium text-text-2"
                  >
                    {label}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="relative min-w-0">
            <HeroDashboardMockup />
          </div>
        </div>
      </div>
    </section>
  );
}
