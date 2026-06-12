import { m } from "@runsheet/i18n2/messages";
import { buttonVariants } from "@runsheet/ui/components/ui/button";
import { Separator } from "@runsheet/ui/components/ui/separator";
import { CookieSettingsButton } from "@/components/site/CookieSettingsButton";
import { Logo } from "@/components/site/Logo";
import { SITE } from "@/config/site";
import { type Locale, localeHref } from "@/lib/i18n";

type FooterProps = {
  locale: Locale;
  cookieConsentEnabled?: boolean;
  /** `full` for the landing page, `compact` for the 404 page. */
  variant?: "full" | "compact";
};

function StatusLine({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-text-2">
      <span
        className="pulse-ok size-1.5 rounded-full bg-status-green"
        aria-hidden="true"
      />
      {label}
    </span>
  );
}

const privacyHref = (locale: Locale): string =>
  locale === "nl" ? "/nl/privacy" : "/privacy";

function FooterLinks({
  cookieConsentEnabled,
  locale,
}: {
  cookieConsentEnabled: boolean;
  locale: Locale;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <StatusLine label={m.common_footer_status()} />
      <a
        href={privacyHref(locale)}
        className={buttonVariants({
          variant: "link",
          size: "sm",
          className:
            "h-auto p-0 font-mono text-[12.5px] font-medium tracking-[0.02em] text-text-2 hover:text-foreground",
        })}
      >
        {m.common_footer_privacy()}
      </a>
      {cookieConsentEnabled ? (
        <CookieSettingsButton label={m.common_cookie_settings()} />
      ) : null}
    </div>
  );
}

export function Footer({
  cookieConsentEnabled = SITE.cookieConsentEnabled,
  locale,
  variant = "full",
}: FooterProps) {
  const copyright = m.common_footer_copyright();

  if (variant === "compact") {
    return (
      <footer className="border-t border-border-1 bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-[12.5px] tracking-[0.02em] text-text-2">
            <span>{copyright}</span>
            <FooterLinks
              cookieConsentEnabled={cookieConsentEnabled}
              locale={locale}
            />
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t border-border-1 bg-surface">
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <Logo href={localeHref(locale)} label={m.common_home_aria()} />
          <p className="max-w-md text-[13px] leading-relaxed text-text-2 sm:text-right">
            {m.common_footer_summary()}
          </p>
        </div>
        <Separator className="mt-8 bg-border-1" />
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 font-mono text-[12.5px] tracking-[0.02em] text-text-2">
          <span>{copyright}</span>
          <FooterLinks
            cookieConsentEnabled={cookieConsentEnabled}
            locale={locale}
          />
        </div>
      </div>
    </footer>
  );
}
