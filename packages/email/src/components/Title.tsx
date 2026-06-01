import type { ReactNode } from "react";
import * as React from "react";
import { Text } from "react-email";
import { colors, fontFamily, typography } from "../theme";

export const Title = ({
  children,
}: {
  children: ReactNode;
}): React.ReactElement => (
  <Text
    className="eml-title"
    style={{
      margin: "0 0 12px 0",
      fontFamily,
      fontSize: typography.title.fontSize,
      lineHeight: typography.title.lineHeight,
      fontWeight: typography.title.fontWeight,
      letterSpacing: typography.title.letterSpacing,
      color: colors.textPrimary,
    }}
  >
    {children}
  </Text>
);
