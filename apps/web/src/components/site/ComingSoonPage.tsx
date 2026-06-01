import { EarlyAccessSection } from "@/components/site/EarlyAccessSection";
import { FeaturesSection } from "@/components/site/FeaturesSection";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { HeroSection } from "@/components/site/HeroSection";
import { PricingSection } from "@/components/site/PricingSection";
import { TrustSection } from "@/components/site/TrustSection";
import type { Locale } from "@/lib/i18n";

/**
 * Full bilingual coming-soon landing page. Section copy resolves from the ambient
 * locale (URL/ALS); `locale` is only threaded to the components that build locale-aware
 * URLs (Header / Footer).
 */
export function ComingSoonPage({ locale }: { locale: Locale }) {
  return (
    <>
      <Header locale={locale} />
      <main id="main-content">
        <HeroSection />
        <FeaturesSection />
        <TrustSection />
        <PricingSection />
        <EarlyAccessSection />
      </main>
      <Footer locale={locale} />
    </>
  );
}
