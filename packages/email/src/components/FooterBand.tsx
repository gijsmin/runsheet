import type { ReactNode } from "react";
import * as React from "react";
import { Section, Text } from "react-email";
import { colors, fontFamily, typography } from "../theme";

/**
 * Tinted band that sits at the bottom of the main card to hold ancillary copy
 * like "Not expecting this invitation?". Rendered as a sibling of the card
 * body inside the card (see BaseLayout's `footerBand` prop) so it naturally
 * spans the card edge-to-edge — no negative-margin trickery, which tables
 * don't honour anyway.
 */
export const FooterBand = ({
  children,
}: {
  children: ReactNode;
}): React.ReactElement => (
  <Section
    className="eml-footer-band"
    style={{
      padding: "16px 32px",
      backgroundColor: colors.subtleBg,
      borderTop: `1px solid ${colors.borderSolid}`,
    }}
  >
    <Text
      style={{
        margin: 0,
        fontFamily,
        fontSize: typography.caption.fontSize,
        lineHeight: typography.caption.lineHeight,
        color: colors.textMuted,
      }}
    >
      {children}
    </Text>
  </Section>
);
