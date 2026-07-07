import { type Locale, translate } from "@runsheet/i18n";
import * as React from "react";
import { Link, Text } from "react-email";
import { colors, fontFamily, typography } from "../theme";

/**
 * "Button not working? Copy this link…" fallback used after every CTA that
 * carries a single-use token. The wrapper has class `eml-fallback` so mobile
 * CSS can apply word-break: break-all to long URLs.
 */
export const FallbackLink = ({
  href,
  label,
  locale,
}: {
  href: string;
  label?: string;
  locale: Locale;
}): React.ReactElement => {
  const finalLabel =
    label ?? translate("email.common.fallbackLinkLabel", undefined, locale);
  return (
    <>
      <Text
        style={{
          margin: "0 0 2px 0",
          fontFamily,
          fontSize: typography.caption.fontSize,
          lineHeight: typography.caption.lineHeight,
          color: colors.textMuted,
        }}
      >
        {finalLabel}
      </Text>
      <Text
        className="eml-fallback"
        style={{
          margin: "0 0 20px 0",
          fontFamily,
          fontSize: typography.caption.fontSize,
          lineHeight: typography.caption.lineHeight,
        }}
      >
        <Link
          href={href}
          style={{ color: colors.accent, textDecoration: "underline" }}
        >
          {href}
        </Link>
      </Text>
    </>
  );
};
