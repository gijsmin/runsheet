import type { ReactNode } from "react";
import * as React from "react";
import { Button } from "react-email";
import { buttonStyle, type CtaButtonVariant } from "./CtaButton";

export const InlineCtaButton = ({
  href,
  children,
  variant = "primary",
}: {
  href: string;
  children: ReactNode;
  variant?: CtaButtonVariant;
}): React.ReactElement => (
  <Button href={href} style={buttonStyle(variant)}>
    {children}
  </Button>
);
