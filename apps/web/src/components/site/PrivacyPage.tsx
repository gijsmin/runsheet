import { m } from "@runsheet/i18n2/messages";
import { Badge } from "@/components/site/Badge";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import type { Locale } from "@/lib/i18n";

type PrivacySection = {
  title: string;
  body: string;
};

const privacySections = (locale: Locale): PrivacySection[] => [
  {
    title: m.privacy_section_site_title({}, { locale }),
    body: m.privacy_section_site_body({}, { locale }),
  },
  {
    title: m.privacy_section_cookies_title({}, { locale }),
    body: m.privacy_section_cookies_body({}, { locale }),
  },
  {
    title: m.privacy_section_gtm_title({}, { locale }),
    body: m.privacy_section_gtm_body({}, { locale }),
  },
  {
    title: m.privacy_section_form_title({}, { locale }),
    body: m.privacy_section_form_body({}, { locale }),
  },
  {
    title: m.privacy_section_rights_title({}, { locale }),
    body: m.privacy_section_rights_body({}, { locale }),
  },
  {
    title: m.privacy_section_contact_title({}, { locale }),
    body: m.privacy_section_contact_body({}, { locale }),
  },
];

export function PrivacyPage({ locale }: { locale: Locale }) {
  return (
    <div className="flex min-h-dvh flex-col bg-bg text-foreground">
      <Header locale={locale} variant="notFound" />
      <main id="main-content" className="flex-1">
        <section className="mx-auto max-w-3xl px-5 py-14 sm:px-8 sm:py-16">
          <Badge>{m.privacy_badge({}, { locale })}</Badge>
          <h1 className="mt-5 text-balance text-[clamp(32px,5vw,48px)] font-bold leading-[1.05] tracking-[-0.03em]">
            {m.privacy_title({}, { locale })}
          </h1>
          <p className="mt-4 max-w-2xl text-pretty text-[16px] leading-relaxed text-text-2">
            {m.privacy_intro({}, { locale })}
          </p>
          <p className="label mt-6 text-[11px] text-text-3">
            {m.privacy_last_updated({}, { locale })}
          </p>

          <div className="mt-10 flex flex-col border-t border-border-1">
            {privacySections(locale).map((section) => (
              <section
                key={section.title}
                className="border-b border-border-1 py-7"
              >
                <h2 className="text-[18px] font-semibold tracking-[-0.01em]">
                  {section.title}
                </h2>
                <p className="mt-3 text-pretty text-[15px] leading-relaxed text-text-2">
                  {section.body}
                </p>
              </section>
            ))}
          </div>
        </section>
      </main>
      <Footer locale={locale} />
    </div>
  );
}
