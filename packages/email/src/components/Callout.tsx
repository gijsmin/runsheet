import type { CSSProperties, ReactNode } from "react";
import * as React from "react";
import { Section, Text } from "react-email";
import { colors, fontFamily, radii, typography } from "../theme";

type CalloutVariant = "neutral" | "warning" | "success";

type VariantStyles = {
  container: CSSProperties;
  heading: CSSProperties;
  body: CSSProperties;
};

const containerBase: CSSProperties = {
  margin: "0 0 20px 0",
  padding: "12px 14px",
  borderRadius: radii.callout,
  borderWidth: "1px",
  borderStyle: "solid",
};

const headingBase: CSSProperties = {
  margin: "0 0 4px 0",
  fontFamily,
  fontSize: typography.eyebrow.fontSize,
  fontWeight: typography.eyebrow.fontWeight,
  letterSpacing: typography.eyebrow.letterSpacing,
  textTransform: "uppercase",
  lineHeight: 1.2,
};

const bodyBase: CSSProperties = {
  margin: 0,
  fontFamily,
  fontSize: typography.body.fontSize,
  lineHeight: typography.body.lineHeight,
};

const variants: Record<CalloutVariant, VariantStyles> = {
  neutral: {
    container: {
      ...containerBase,
      backgroundColor: colors.appBg,
      borderColor: colors.borderSolid,
    },
    heading: { ...headingBase, color: colors.textPrimary },
    body: { ...bodyBase, color: colors.textPrimary },
  },
  warning: {
    container: {
      ...containerBase,
      backgroundColor: colors.warningBg,
      borderColor: colors.warning,
    },
    heading: { ...headingBase, color: colors.warningText },
    body: { ...bodyBase, color: colors.warningText },
  },
  success: {
    container: {
      ...containerBase,
      backgroundColor: colors.successBg,
      borderColor: colors.success,
    },
    heading: { ...headingBase, color: colors.successText },
    body: { ...bodyBase, color: colors.successText },
  },
};

export const Callout = ({
  heading,
  children,
  variant = "neutral",
}: {
  heading?: ReactNode;
  children: ReactNode;
  variant?: CalloutVariant;
}): React.ReactElement => {
  const v = variants[variant];
  return (
    <Section style={v.container}>
      {heading ? <Text style={v.heading}>{heading}</Text> : null}
      <Text style={v.body}>{children}</Text>
    </Section>
  );
};
