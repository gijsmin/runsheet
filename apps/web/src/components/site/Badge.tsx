import { Badge as UiBadge } from "@runsheet/ui/components/ui/badge";
import { cn } from "@runsheet/ui/lib/utils";
import type { ReactNode } from "react";

type BadgeTone = "accent" | "dark";
type BadgeSize = "sm" | "md";

type BadgeProps = {
  children: ReactNode;
  /** Colour scheme — `accent` on light sections, `dark` on the trust band. */
  tone?: BadgeTone;
  /** `sm` for the compact header chip, `md` for section eyebrows. */
  size?: BadgeSize;
  /** Show a pulsing accent dot. */
  pulse?: boolean;
  className?: string;
};

const TONES: Record<BadgeTone, string> = {
  accent: "border-brand/20 bg-brand-soft text-brand-soft-fg",
  dark: "border-primary-foreground/15 bg-primary-foreground/[0.06] text-primary-foreground/75",
};

const SIZES: Record<BadgeSize, string> = {
  sm: "gap-1.5 px-2.5 py-1 text-[10px]",
  md: "gap-2 px-3 py-1.5 text-[11px]",
};

/** Mono uppercase pill used as a section eyebrow / status chip. */
export function Badge({
  children,
  tone = "accent",
  size = "md",
  pulse = false,
  className,
}: BadgeProps) {
  return (
    <UiBadge
      variant="outline"
      className={cn(
        "label inline-flex items-center rounded-full border font-medium",
        TONES[tone],
        SIZES[size],
        className,
      )}
    >
      {pulse ? (
        <span
          className="pulse size-1.5 rounded-full bg-brand"
          aria-hidden="true"
        />
      ) : null}
      {children}
    </UiBadge>
  );
}
