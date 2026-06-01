import type { ReactNode } from "react";
import * as React from "react";
import { Text } from "react-email";
import { colors, fontFamily, typography } from "../theme";

/**
 * Small uppercase kicker shown above the title in every system template.
 * Always coloured `accent` per docs/designs/emails/colors.png + per-template
 * exports. The previous "success/destructive" variants from components.tsx are
 * intentionally not carried over — the design uses a single eyebrow treatment
 * and lets callouts carry the success/danger semantic instead.
 */
export const Eyebrow = ({
  children,
}: {
  children: ReactNode;
}): React.ReactElement => (
  <Text
    style={{
      margin: "0 0 10px 0",
      fontFamily,
      fontSize: typography.eyebrow.fontSize,
      fontWeight: typography.eyebrow.fontWeight,
      letterSpacing: typography.eyebrow.letterSpacing,
      lineHeight: typography.eyebrow.lineHeight,
      textTransform: typography.eyebrow.textTransform,
      color: colors.accent,
    }}
  >
    {children}
  </Text>
);
