import type { CSSProperties, ReactNode } from "react";
import * as React from "react";
import { Button, Section } from "react-email";
import { colors, fontFamily, radii, typography } from "../theme";

export type CtaButtonVariant = "primary" | "destructive" | "secondary";

export const buttonStyle = (variant: CtaButtonVariant): CSSProperties => {
  const base: CSSProperties = {
    display: "inline-block",
    boxSizing: "border-box",
    padding: "13px 18px",
    borderRadius: radii.button,
    fontFamily,
    fontSize: typography.buttonLabel.fontSize,
    fontWeight: typography.buttonLabel.fontWeight,
    lineHeight: typography.buttonLabel.lineHeight,
    textDecoration: "none",
    textAlign: "center",
  };
  if (variant === "primary") {
    return {
      ...base,
      backgroundColor: colors.accent,
      color: colors.accentText,
    };
  }
  if (variant === "destructive") {
    return {
      ...base,
      backgroundColor: colors.danger,
      color: colors.dangerText,
    };
  }
  return {
    ...base,
    backgroundColor: colors.cardBg,
    color: colors.textPrimary,
    border: `1px solid ${colors.secondaryBorderSolid}`,
  };
};

/**
 * Standalone CTA wrapped in a block container so it gets its own vertical
 * rhythm. Use this when the button is on its own line.
 */
export const CtaButton = ({
  href,
  children,
  variant = "primary",
}: {
  href: string;
  children: ReactNode;
  variant?: CtaButtonVariant;
}): React.ReactElement => (
  <Section className="eml-btn-wrap" style={{ margin: "8px 0 20px 0" }}>
    <Button href={href} style={buttonStyle(variant)}>
      {children}
    </Button>
  </Section>
);
