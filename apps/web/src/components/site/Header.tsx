import { m } from "@runsheet/i18n2/messages";
import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import { Badge } from "@/components/site/Badge";
import { LanguageSwitcher } from "@/components/site/LanguageSwitcher";
import { Logo } from "@/components/site/Logo";
import { EVENTS } from "@/lib/analytics";
import { type Locale, localeHref } from "@/lib/i18n";

type HeaderProps = {
  locale: Locale;
  /** `home` is sticky with the early-access CTA; `notFound` links back home. */
  variant?: "home" | "notFound";
};

export function Header({ locale, variant = "home" }: HeaderProps) {
  const home = localeHref(locale);
  return (
    <header
      className={cn(
        "z-50 border-b border-border-1 bg-bg/80 backdrop-blur-md backdrop-saturate-150",
        variant === "home" && "sticky top-0",
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-5 sm:px-8">
        <Logo href={home} label={m.common_home_aria()} />
        <Badge size="sm" pulse>
          {m.common_coming_soon()}
        </Badge>
        <span className="flex-1" />
        <LanguageSwitcher locale={locale} />
        {variant === "home" ? (
          <Button
            nativeButton={false}
            render={
              <a href="#early-access" data-event={EVENTS.earlyAccessClick}>
                {m.common_cta_early_access()}
              </a>
            }
            className="hidden shadow-lg sm:inline-flex"
          />
        ) : (
          <Button
            nativeButton={false}
            render={<a href={home}>{m.common_cta_back_home()}</a>}
            variant="outline"
            className="hidden shadow-lg sm:inline-flex"
          />
        )}
      </div>
    </header>
  );
}
