import { m } from "@runsheet/i18n2/messages";
import { cn } from "@runsheet/ui/lib/utils";
import { useEffect, useRef } from "react";
import { ChevronDownIcon } from "@/components/site/icons";
import { EVENTS } from "@/lib/analytics";
import { type Locale, localeHref, locales } from "@/lib/i18n";

/** Endonym for a locale (identical in every language), shown in the dropdown options. */
function languageName(code: Locale): string {
  return code === "en"
    ? m.common_language_name_en()
    : m.common_language_name_nl();
}

/**
 * Header language dropdown built on a native `<details>` so the locale links are in the
 * DOM and usable without JS. A small enhancement closes it on Escape / outside click.
 * Each option is a real `<a>` (full reload) carrying `data-event` + `hreflang`.
 */
export function LanguageSwitcher({ locale }: { locale: Locale }) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const details = ref.current;
    if (!details) return;
    const close = () => {
      details.open = false;
    };
    const onClick = (event: MouseEvent) => {
      if (details.open && !details.contains(event.target as Node)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && details.open) {
        close();
        details.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <details ref={ref} className="relative">
      <summary
        aria-label={m.common_choose_language()}
        className="flex h-9 cursor-pointer list-none items-center gap-1.5 rounded-lg border border-border-2 bg-surface/70 px-2.5 text-[13px] font-medium text-text-2 transition select-none hover:border-border-3 hover:text-foreground [&::-webkit-details-marker]:hidden"
      >
        <span className="label text-[11px]">{locale}</span>
        <ChevronDownIcon className="size-3.5 text-text-3" />
      </summary>
      <div
        role="menu"
        aria-label={m.common_language_label()}
        className="absolute right-0 z-50 mt-2 min-w-[11rem] overflow-hidden rounded-xl border border-border-2 bg-surface p-1 shadow-lift"
      >
        {locales.map((code) => {
          const active = code === locale;
          return (
            <a
              key={code}
              href={localeHref(code)}
              hrefLang={code}
              data-event={EVENTS.languageSwitch}
              aria-current={active ? "true" : undefined}
              className={cn(
                "flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-[13.5px] transition hover:bg-bg",
                active ? "font-medium text-brand-soft-fg" : "text-text-2",
              )}
            >
              {languageName(code)}
              <span className="label text-[10px] text-text-3">{code}</span>
            </a>
          );
        })}
      </div>
    </details>
  );
}
