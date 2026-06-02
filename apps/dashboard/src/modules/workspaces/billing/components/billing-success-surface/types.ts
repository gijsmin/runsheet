import type { ReactElement, ReactNode } from "react";

export type BillingSuccessTone = "success" | "pending";

export type BillingSuccessRow = {
  label: string;
  value: string;
};

export type BillingSuccessAction = {
  label: string;
  node?: ReactElement;
  onClick?: () => void;
  showArrow?: boolean;
};

export type BillingSuccessSurfaceProps = {
  tone: BillingSuccessTone;
  title: string;
  body: ReactNode;
  desktopRows: BillingSuccessRow[];
  mobileRows: BillingSuccessRow[];
  primaryAction: BillingSuccessAction;
  secondaryAction: BillingSuccessAction;
  footer: string;
  ariaLive?: "off" | "polite";
};
