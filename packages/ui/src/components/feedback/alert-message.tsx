import {
  CheckCircleIcon,
  CircleAlertIcon,
  InfoIcon,
  TriangleAlertIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

type AlertTone = "error" | "info" | "neutral" | "success" | "warning";
type AlertActionPlacement = "aside" | "below";
type AlertActionAlign = "center" | "start";
type AlertSize = "default" | "sm";

const SIZE_CLASSES: Record<AlertSize, string> = {
  default: "mb-3.5 px-3 py-2.5 text-sm leading-snug",
  sm: "px-3 py-2 text-xs leading-5",
};

const SIZE_ICON_CLASSES: Record<AlertSize, string> = {
  default: "mt-px size-4",
  sm: "mt-0.5 size-3.5",
};

const SIZE_GAP_CLASSES: Record<AlertSize, string> = {
  default: "gap-2.5",
  sm: "gap-2",
};

const TONE_CLASSES: Record<AlertTone, string> = {
  error:
    "border-destructive-border bg-status-red-soft text-destructive-foreground",
  info: "border-brand/20 bg-brand-soft text-brand-soft-fg",
  neutral: "border-border-1 bg-surface-2 text-text-2",
  warning:
    "border-status-yellow/30 bg-status-yellow-soft text-status-yellow-fg",
  success: "border-status-green/30 bg-status-green-soft text-status-green-fg",
};

const ICON_CLASSES: Record<AlertTone, string> = {
  error: "text-destructive",
  info: "text-brand-soft-fg",
  neutral: "text-text-3",
  warning: "text-status-yellow-fg",
  success: "text-status-green-fg",
};

const ICONS: Record<AlertTone, typeof TriangleAlertIcon> = {
  error: TriangleAlertIcon,
  info: InfoIcon,
  neutral: InfoIcon,
  warning: CircleAlertIcon,
  success: CheckCircleIcon,
};

export const getAlertMessageToneClasses = (tone: AlertTone): string =>
  TONE_CLASSES[tone];

/** Inline alert message supporting action feedback and compact banners. */
export const AlertMessage = ({
  title,
  children,
  action,
  actionAlign = "center",
  actionClassName,
  actionPlacement = "aside",
  className,
  id,
  icon,
  role = "alert",
  size = "default",
  tone = "error",
}: {
  title?: ReactNode | undefined;
  children: ReactNode;
  action?: ReactNode | undefined;
  actionAlign?: AlertActionAlign | undefined;
  actionClassName?: string | undefined;
  actionPlacement?: AlertActionPlacement | undefined;
  className?: string | undefined;
  id?: string | undefined;
  icon?: ReactNode | undefined;
  role?: "alert" | "status" | undefined;
  size?: AlertSize | undefined;
  tone?: AlertTone | undefined;
}) => {
  const Icon = ICONS[tone];
  const asideAction = Boolean(action) && actionPlacement === "aside";
  return (
    <div
      id={id}
      role={role}
      aria-live="polite"
      className={cn(
        "rounded-auth-alert border",
        SIZE_CLASSES[size],
        getAlertMessageToneClasses(tone),
        asideAction
          ? "flex flex-col gap-3 md:flex-row md:justify-between"
          : `flex flex-col ${SIZE_GAP_CLASSES[size]}`,
        asideAction && actionAlign === "center" && "md:items-center",
        asideAction && actionAlign === "start" && "md:items-start",
        className,
      )}
    >
      <div
        className={cn(
          "flex min-w-0 flex-1 items-start",
          SIZE_GAP_CLASSES[size],
        )}
      >
        {icon ?? (
          <Icon
            className={cn(
              "shrink-0",
              SIZE_ICON_CLASSES[size],
              ICON_CLASSES[tone],
            )}
            aria-hidden="true"
          />
        )}
        <div className="min-w-0 flex-1">
          {title ? <strong className="font-semibold">{title}</strong> : null}
          {title ? " " : null}
          {children}
        </div>
      </div>
      {action ? (
        <div
          className={cn(
            actionPlacement === "aside"
              ? "flex shrink-0 pl-6 md:pl-0"
              : "flex flex-wrap items-center gap-2 pl-6",
            actionClassName,
          )}
        >
          {action}
        </div>
      ) : null}
    </div>
  );
};
