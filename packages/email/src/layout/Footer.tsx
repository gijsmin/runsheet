import { type Locale, translate } from "@runsheet/i18n";
import React from "react";
import { Container, Link, Text } from "react-email";
import { colors, fontFamily, sizing, typography } from "../theme";
import { useEmailFooterLinks } from "./footer-context";

const linkStyle = {
  color: colors.textSecondary,
};

export const Footer = ({ locale }: { locale: Locale }): React.ReactElement => {
  const t = (key: Parameters<typeof translate>[0]) =>
    translate(key, undefined, locale);
  const footerLinks = useEmailFooterLinks();
  const dotSep = (
    <span style={{ color: colors.textSecondary, padding: "0 6px" }}>·</span>
  );
  const managePreferencesUrl =
    footerLinks.managePreferencesUrl ?? t("email.common.managePreferencesUrl");
  return (
    <Container
      className="eml-footer-outer"
      style={{
        maxWidth: sizing.cardMaxWidth,
        margin: "0 auto",
        padding: "20px 0 0 0",
      }}
    >
      <Text
        style={{
          margin: "0 0 6px 0",
          textAlign: "center",
          fontFamily,
          fontSize: typography.caption.fontSize,
          lineHeight: typography.caption.lineHeight,
          color: colors.textMuted,
        }}
      >
        {t("email.common.footerBrand")}
      </Text>
      <Text
        style={{
          margin: "0 0 6px 0",
          textAlign: "center",
          fontFamily,
          fontSize: typography.caption.fontSize,
          lineHeight: typography.caption.lineHeight,
        }}
      >
        <Link href={t("email.common.helpCenterUrl")} style={linkStyle}>
          {t("email.common.helpCenter")}
        </Link>
        {dotSep}
        <Link href={managePreferencesUrl} style={linkStyle}>
          {t("email.common.managePreferences")}
        </Link>
        {footerLinks.unsubscribeUrl ? (
          <>
            {dotSep}
            <Link href={footerLinks.unsubscribeUrl} style={linkStyle}>
              {t("email.common.unsubscribe")}
            </Link>
          </>
        ) : null}
        {dotSep}
        <Link href={t("email.common.privacyUrl")} style={linkStyle}>
          {t("email.common.privacy")}
        </Link>
      </Text>
      <Text
        style={{
          margin: 0,
          textAlign: "center",
          fontFamily,
          fontSize: "11px",
          lineHeight: 1.5,
          color: colors.textMuted,
        }}
      >
        {t("email.common.footerAddress")}
      </Text>
    </Container>
  );
};
