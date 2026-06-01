import { m } from "@runsheet/i18n2/messages";
import { Badge } from "@/components/site/Badge";
import { CTA_GLOW } from "@/components/site/backgrounds";
import { EarlyAccessForm } from "@/components/site/EarlyAccessForm";
import { FadeIn } from "@/components/site/FadeIn";

export function EarlyAccessSection() {
  return (
    <section id="early-access" className="px-5 py-16 sm:px-8 lg:py-24">
      <FadeIn
        className="relative mx-auto max-w-3xl overflow-hidden rounded-3xl border border-border-2 bg-surface p-10 text-center shadow-soft sm:p-14"
        style={{ background: CTA_GLOW }}
      >
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 opacity-70"
          style={{
            background:
              "linear-gradient(90deg,transparent,var(--brand),transparent)",
          }}
          aria-hidden="true"
        />
        <Badge pulse>{m.web_early_badge()}</Badge>
        <h2 className="mt-5 text-balance text-[clamp(26px,4vw,38px)] font-semibold leading-[1.1] tracking-[-0.024em]">
          {m.web_early_heading()}
        </h2>
        <p className="mx-auto mt-4 max-w-md text-pretty text-[16px] leading-relaxed text-text-2">
          {m.web_early_body()}
        </p>
        <EarlyAccessForm />
        <p className="mt-4 text-[13px] text-text-2">{m.web_early_note()}</p>
      </FadeIn>
    </section>
  );
}
