import { m } from "@runsheet/i18n2/messages";
import { Separator } from "@runsheet/ui/components/ui/separator";
import { Logo } from "@/components/site/Logo";
import { type Locale, localeHref } from "@/lib/i18n";

type FooterProps = {
  locale: Locale;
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

export function Footer({ locale, variant = "full" }: FooterProps) {
  const copyright = m.common_footer_copyright();
  const status = m.common_footer_status();

  if (variant === "compact") {
    return (
      <footer className="border-t border-border-1 bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-[12.5px] tracking-[0.02em] text-text-2">
            <span>{copyright}</span>
            <StatusLine label={status} />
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
          <StatusLine label={status} />
        </div>
      </div>
    </footer>
  );
}
