import {
  DesktopSuccessCard,
  MobileSuccessLayout,
} from "./billing-success-surface/layouts";
import type { BillingSuccessSurfaceProps } from "./billing-success-surface/types";

export const BillingSuccessSurface = ({
  tone,
  title,
  body,
  desktopRows,
  mobileRows,
  primaryAction,
  secondaryAction,
  footer,
  ariaLive = "off",
}: BillingSuccessSurfaceProps) => {
  return (
    <section
      aria-live={ariaLive === "polite" ? "polite" : undefined}
      className="flex w-full flex-1"
    >
      <DesktopSuccessCard
        tone={tone}
        title={title}
        body={body}
        rows={desktopRows}
        primaryAction={primaryAction}
        secondaryAction={secondaryAction}
        footer={footer}
      />
      <MobileSuccessLayout
        tone={tone}
        title={title}
        body={body}
        rows={mobileRows}
        primaryAction={primaryAction}
        secondaryAction={secondaryAction}
        footer={footer}
      />
    </section>
  );
};
