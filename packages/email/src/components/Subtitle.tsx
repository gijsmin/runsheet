import type { ReactNode } from "react";
import * as React from "react";
import { Text } from "react-email";
import { colors, fontFamily, typography } from "../theme";

export const Subtitle = ({
  children,
}: {
  children: ReactNode;
}): React.ReactElement => (
  <Text
    style={{
      margin: "0 0 20px 0",
      fontFamily,
      fontSize: typography.subtitle.fontSize,
      lineHeight: typography.subtitle.lineHeight,
      fontWeight: typography.subtitle.fontWeight,
      color: colors.textSecondary,
    }}
  >
    {children}
  </Text>
);
