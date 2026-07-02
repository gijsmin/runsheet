import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import type { LinkProps } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/routing/button-link";
import { AuthFooter } from "@/modules/auth/components/auth-footer";

type Tone = "info" | "success" | "danger";
type CtaVariant = "primary" | "outline";

type LinkCta = {
  label: ReactNode;
  to: NonNullable<LinkProps["to"]>;
  onClick?: never;
};

type ButtonCta = {
  label: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  to?: never;
};

type Props = {
  icon: ReactNode;
  tone: Tone;
  title: string;
  body: ReactNode;
  primaryCta: LinkCta | ButtonCta;
  ctaVariant?: CtaVariant;
  helper?: ReactNode;
  alert?: boolean;
};

/** Status-only auth card for confirmation, unavailable, and retry states. */
export const StatusFeedbackCard = ({
  icon,
  tone,
  title,
  body,
  primaryCta,
  ctaVariant = "primary",
  helper,
  alert = false,
}: Props) => (
  <div className="flex flex-col" role={alert ? "alert" : undefined}>
    <div
      className={cn(
        "mb-4 flex size-14 items-center justify-center rounded-auth-burst",
        TONE_CLASSES[tone],
      )}
      aria-hidden="true"
    >
      {icon}
    </div>
    <h1 className="text-2xl font-semibold leading-heading tracking-display text-foreground sm:text-heading">
      {title}
    </h1>
    <p className="mt-2 mb-5 text-sm leading-body text-text-3">{body}</p>
    {"to" in primaryCta ? (
      <ButtonLink
        to={primaryCta.to}
        variant={ctaVariant === "primary" ? "default" : "outline"}
        className="w-full"
      >
        {primaryCta.label}
      </ButtonLink>
    ) : (
      <Button
        type="button"
        onClick={primaryCta.onClick}
        disabled={primaryCta.disabled}
        variant={ctaVariant === "primary" ? "default" : "outline"}
        size="lg"
        className="w-full"
      >
        {primaryCta.label}
      </Button>
    )}
    {helper && <AuthFooter>{helper}</AuthFooter>}
  </div>
);

const TONE_CLASSES: Record<Tone, string> = {
  info: "bg-brand-soft text-brand-soft-fg",
  success: "bg-status-green-soft text-status-green-fg",
  danger: "bg-status-red-soft text-destructive",
};
