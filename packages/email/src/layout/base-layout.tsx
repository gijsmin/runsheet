import type { Locale } from "@runsheet/i18n";
import type { ReactNode } from "react";
import React from "react";
import { Body, Container, Head, Html, Preview, Section } from "react-email";
import { emailCss } from "../styles/mobile";
import { colors, fontFamily, radii, sizing } from "../theme";
import { Footer } from "./Footer";
import { Header } from "./Header";

export type BaseLayoutProps = {
  previewText: string;
  locale: Locale;
  children: ReactNode;
  /**
   * Optional tinted band rendered as a sibling of the main body section
   * inside the card. Used for ancillary copy like "Not expecting this
   * invitation?". Pass `<FooterBand>{copy}</FooterBand>` from the template.
   *
   * Rendered as a sibling (not inside the body padding) so it spans the full
   * card width without negative-margin hacks — tables don't honour those.
   */
  footerBand?: ReactNode;
};

export const BaseLayout = ({
  previewText,
  locale,
  children,
  footerBand,
}: BaseLayoutProps): React.ReactElement => (
  <Html
    lang={locale}
    style={{
      margin: 0,
      backgroundColor: colors.appBg,
      color: colors.textPrimary,
      fontFamily,
    }}
  >
    <Head>
      {/* No React Email primitive exists for client colour-scheme meta/style tags. */}
      <meta name="color-scheme" content="light only" />
      <meta name="supported-color-schemes" content="light" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <style>{emailCss}</style>
    </Head>
    <Preview>{previewText}</Preview>
    <Body
      className="eml-page"
      style={{
        margin: 0,
        backgroundColor: colors.appBg,
        color: colors.textPrimary,
        fontFamily,
      }}
    >
      <Header />
      <Container
        className="eml-card"
        style={{
          maxWidth: sizing.cardMaxWidth,
          margin: "0 auto",
          backgroundColor: colors.cardBg,
          border: `1px solid ${colors.border}`,
          borderRadius: radii.card,
          overflow: "hidden",
        }}
      >
        <Section
          className="eml-card-body"
          style={{ padding: "32px 32px 28px 32px" }}
        >
          {children}
        </Section>
        {footerBand}
      </Container>
      <Footer locale={locale} />
    </Body>
  </Html>
);
