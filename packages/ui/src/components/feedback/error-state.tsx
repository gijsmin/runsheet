import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

type ErrorStateTone = "default" | "danger";

type ErrorStateProps = {
  title: ReactNode;
  description?: ReactNode | undefined;
  eyebrow?: ReactNode | undefined;
  icon?: ReactNode | undefined;
  actions?: ReactNode | undefined;
  fullScreen?: boolean | undefined;
  tone?: ErrorStateTone | undefined;
  role?: "alert" | "status" | undefined;
  className?: string | undefined;
};

const TONE_ICON_CLASSES: Record<ErrorStateTone, string> = {
  default: "bg-muted text-muted-foreground",
  danger: "bg-status-red-soft text-destructive",
};

/** Centered error/not-found surface; copy and call-to-action are provided by callers. */
export const ErrorState = ({
  title,
  description,
  eyebrow,
  icon,
  actions,
  fullScreen = false,
  tone = "default",
  role,
  className,
}: ErrorStateProps) => (
  <div
    role={role}
    className={cn(
      fullScreen
        ? "flex min-h-svh w-full items-center justify-center bg-background px-6"
        : "flex w-full items-center justify-center py-16",
      className,
    )}
  >
    <div className="flex max-w-sm flex-col items-center text-center">
      {icon ? (
        <div
          className={cn(
            "mb-4 flex size-12 items-center justify-center rounded-full",
            TONE_ICON_CLASSES[tone],
          )}
        >
          {icon}
        </div>
      ) : null}
      {eyebrow ? (
        <p className="text-sm font-medium text-text-3">{eyebrow}</p>
      ) : null}
      <h1
        className={cn(
          "text-base font-semibold text-foreground",
          eyebrow ? "mt-2" : null,
        )}
      >
        {title}
      </h1>
      {description ? (
        <p className="mt-2 text-sm leading-body text-text-3">{description}</p>
      ) : null}
      {actions ? <div className="mt-4">{actions}</div> : null}
    </div>
  </div>
);
