import { m } from "@runsheet/i18n2/messages";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { Button, buttonVariants } from "@runsheet/ui/components/ui/button";
import { useEffect, useState } from "react";
import {
  type CookieConsent,
  readEffectiveCookieConsent,
  writeCookieConsent,
} from "@/lib/cookie-consent";
import { loadGoogleTagManager, pushMarketingEvent } from "@/lib/gtm";
import type { Locale } from "@/lib/i18n";

type ConsentState = CookieConsent | null | "loading";

type CookieConsentBarProps = {
  cookieConsentEnabled: boolean;
  gtmId: string | null;
  locale: Locale;
};

const privacyHref = (locale: Locale): string =>
  locale === "nl" ? "/nl/privacy" : "/privacy";

export function CookieConsentBar({
  cookieConsentEnabled,
  gtmId,
  locale,
}: CookieConsentBarProps) {
  const [decision, setDecision] = useState<ConsentState>("loading");

  useEffect(() => {
    const stored = readEffectiveCookieConsent({ cookieConsentEnabled });
    setDecision(stored);
    if (stored === "accepted") loadGoogleTagManager(gtmId);
  }, [cookieConsentEnabled, gtmId]);

  useEffect(() => {
    if (decision !== "accepted") return undefined;
    const handleClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const eventElement = event.target.closest<HTMLElement>("[data-event]");
      const eventName = eventElement?.dataset.event;
      if (eventName) pushMarketingEvent(eventName);
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [decision]);

  const saveDecision = (nextDecision: CookieConsent) => {
    writeCookieConsent(nextDecision);
    setDecision(nextDecision);
    if (nextDecision === "accepted") loadGoogleTagManager(gtmId);
  };

  if (decision !== null) return null;

  return (
    <div className="fixed inset-x-3 bottom-3 z-50 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[min(430px,calc(100vw-2.5rem))]">
      <div className="rounded-lg border border-border-1 bg-surface/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_14px_40px_-24px_rgba(16,24,40,0.42)] backdrop-blur-md sm:p-4">
        <div className="flex flex-col gap-3">
          <Badge variant="outline" className="w-fit bg-surface px-2 py-0.5">
            {m.cookie_title()}
          </Badge>
          <p className="text-pretty text-[13px] leading-relaxed text-text-2">
            {m.cookie_body()}{" "}
            <a
              href={privacyHref(locale)}
              className={buttonVariants({
                variant: "link",
                size: "sm",
                className:
                  "inline h-auto p-0 align-baseline text-[13px] font-semibold",
              })}
            >
              {m.common_footer_privacy()}
            </a>
          </p>
          <div className="flex flex-col-reverse gap-2 min-[420px]:flex-row min-[420px]:justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 rounded-lg border-border-3 bg-surface px-3 min-[420px]:min-w-24"
              onClick={() => saveDecision("declined")}
            >
              {m.cookie_decline()}
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-9 rounded-lg px-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_1px_2px_rgba(66,66,174,0.22)] min-[420px]:min-w-36"
              onClick={() => saveDecision("accepted")}
            >
              {m.cookie_accept()}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
