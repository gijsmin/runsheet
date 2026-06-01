import type { ComponentProps, ReactNode } from "react";
import { cn } from "../../lib/utils";
import { Badge } from "../ui/badge";

export type StatusBadgeTone =
  | "neutral"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "purple";

export type StatusBadgeProps = Omit<ComponentProps<"span">, "children"> & {
  label: ReactNode;
  tone?: StatusBadgeTone | undefined;
  dot?: boolean | undefined;
  variant?: "soft" | "outline" | undefined;
  className?: string | undefined;
};

const SOFT_TONE_CLASSES: Record<StatusBadgeTone, string> = {
  neutral: "bg-status-gray-soft text-status-gray-fg",
  success: "bg-status-green-soft text-status-green-fg",
  warning: "bg-status-yellow-soft text-status-yellow-fg",
  danger: "bg-status-red-soft text-status-red-fg",
  info: "bg-brand-soft text-brand-soft-fg",
  purple: "bg-status-purple-soft text-status-purple-fg",
};

const OUTLINE_TONE_CLASSES: Record<StatusBadgeTone, string> = {
  neutral: "border-status-gray/30 bg-surface text-status-gray-fg",
  success: "border-status-green/30 bg-status-green-soft text-status-green-fg",
  warning:
    "border-status-yellow/30 bg-status-yellow-soft text-status-yellow-fg",
  danger: "border-status-red/30 bg-status-red-soft text-status-red-fg",
  info: "border-brand/30 bg-brand-soft text-brand-soft-fg",
  purple: "border-status-purple/30 bg-status-purple-soft text-status-purple-fg",
};

const DOT_TONE_CLASSES: Record<StatusBadgeTone, string> = {
  neutral: "bg-status-gray",
  success: "bg-status-green",
  warning: "bg-status-yellow",
  danger: "bg-status-red",
  info: "bg-brand",
  purple: "bg-status-purple",
};

/** Generic status pill. Domain-specific status mapping stays with callers. */
export const StatusBadge = ({
  label,
  tone = "neutral",
  dot = true,
  variant = "soft",
  className,
  ...props
}: StatusBadgeProps) => (
  <Badge
    variant={variant === "outline" ? "outline" : "ghost"}
    className={cn(
      "font-medium",
      variant === "outline"
        ? OUTLINE_TONE_CLASSES[tone]
        : SOFT_TONE_CLASSES[tone],
      className,
    )}
    {...props}
  >
    {dot ? (
      <span
        className={cn("size-1.5 rounded-full", DOT_TONE_CLASSES[tone])}
        aria-hidden="true"
      />
    ) : null}
    {label}
  </Badge>
);
