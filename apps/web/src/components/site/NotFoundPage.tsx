import { m } from "@runsheet/i18n2/messages";
import { Button } from "@runsheet/ui/components/ui/button";
import { useEffect, useState } from "react";
import { Badge } from "@/components/site/Badge";
import { HERO_GLOW } from "@/components/site/backgrounds";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { ArrowIcon } from "@/components/site/icons";
import { EVENTS, withCurrentSearch } from "@/lib/analytics";
import { type Locale, localeHref } from "@/lib/i18n";

/** Secondary 404 CTA that preserves campaign UTMs across the cross-page hop. */
function EarlyAccessLink({ locale, label }: { locale: Locale; label: string }) {
  const target = `${localeHref(locale)}#early-access`;
  const [href, setHref] = useState(target);
  useEffect(() => {
    setHref(withCurrentSearch(target));
  }, [target]);
  return (
    <Button
      nativeButton={false}
      render={
        <a href={href} data-event={EVENTS.earlyAccessClick}>
          {label}
        </a>
      }
      variant="outline"
      size="lg"
      className="h-12 rounded-xl border-border-3 bg-surface px-5 text-[15px] text-foreground shadow-hair hover:border-border-3 hover:bg-bg"
    />
  );
}

/** Localized 404 page — matches docs/designs/coming-soon/404.html. */
export function NotFoundPage({ locale }: { locale: Locale }) {
  const home = localeHref(locale);
  return (
    <div className="flex min-h-dvh flex-col bg-bg text-foreground">
      <Header locale={locale} variant="notFound" />
      <main
        id="main-content"
        className="relative flex flex-1 items-center overflow-hidden"
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[620px]"
          style={{ background: HERO_GLOW }}
          aria-hidden="true"
        />
        <div className="mx-auto w-full max-w-2xl px-5 py-20 text-center sm:px-8">
          <Badge>{m.not_found_badge()}</Badge>
          <h1 className="mt-6 font-mono text-[clamp(72px,16vw,140px)] font-semibold leading-none tracking-[-0.04em] text-foreground">
            404
          </h1>
          <h2 className="mt-5 text-balance text-[clamp(24px,4vw,34px)] font-semibold leading-[1.1] tracking-[-0.024em]">
            {m.not_found_heading()}
          </h2>
          <p className="mx-auto mt-4 max-w-md text-pretty text-[16px] leading-relaxed text-text-2">
            {m.not_found_body()}
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              nativeButton={false}
              render={
                <a href={home}>
                  {m.common_cta_back_home()}
                  <ArrowIcon data-icon="inline-end" />
                </a>
              }
              size="lg"
              className="h-12 rounded-xl px-5 text-[15px] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_1px_2px_rgba(66,66,174,0.30)]"
            />
            <EarlyAccessLink
              locale={locale}
              label={m.common_cta_early_access()}
            />
          </div>

          <div className="mx-auto mt-12 max-w-sm border-t border-border-1 pt-6">
            <p className="label text-[10.5px] text-text-3">
              {m.not_found_status_label()}
            </p>
            <p className="mt-2 inline-flex items-center gap-2 font-mono text-[13px] text-text-2">
              <span
                className="size-1.5 rounded-full bg-status-yellow shadow-[0_0_0_3px_color-mix(in_srgb,var(--s-yellow)_20%,transparent)]"
                aria-hidden="true"
              />
              {m.not_found_status()}
            </p>
          </div>
        </div>
      </main>
      <Footer locale={locale} variant="compact" />
    </div>
  );
}
