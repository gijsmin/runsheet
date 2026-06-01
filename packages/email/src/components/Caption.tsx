import type { ReactNode } from "react";
import * as React from "react";
import { Text } from "react-email";
import { colors, fontFamily, typography } from "../theme";

export const Caption = ({
  children,
}: {
  children: ReactNode;
}): React.ReactElement => (
  <Text
    style={{
      margin: "0 0 8px 0",
      fontFamily,
      fontSize: typography.caption.fontSize,
      lineHeight: typography.caption.lineHeight,
      color: colors.textMuted,
    }}
  >
    {children}
  </Text>
);
