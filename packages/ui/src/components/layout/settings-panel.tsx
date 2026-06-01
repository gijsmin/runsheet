import { CheckIcon } from "lucide-react";
import * as React from "react";
import { cn } from "../../lib/utils";
import { Spinner } from "../ui/spinner";

export type SettingsPanelGroupVariant = "default" | "danger";
export type SettingsInlineStatusValue = "saving" | "saved" | null;

const SettingsPanelRowContext = React.createContext({
  controlFirstOnMobile: false,
});

/** Section wrapper for dense operator settings panels (v2.5 settings layout). */
export const SettingsPanel = React.forwardRef<
  HTMLElement,
  React.ComponentPropsWithoutRef<"section">
>(({ className, ...props }, ref) => (
  <section
    ref={ref}
    className={cn("flex flex-col gap-4", className)}
    {...props}
  />
));
SettingsPanel.displayName = "SettingsPanel";

/** Header area for a settings panel title and optional description. */
export const SettingsPanelHeader = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<"div">
>(({ className, ...props }, ref) => (
  <div ref={ref} className={className} {...props} />
));
SettingsPanelHeader.displayName = "SettingsPanelHeader";

/** Compact settings panel title. */
export const SettingsPanelTitle = React.forwardRef<
  HTMLHeadingElement,
  React.ComponentPropsWithoutRef<"h2">
>(({ className, ...props }, ref) => (
  <h2
    ref={ref}
    className={cn(
      "text-xs font-medium leading-wide text-foreground",
      className,
    )}
    {...props}
  />
));
SettingsPanelTitle.displayName = "SettingsPanelTitle";

/** Optional supporting copy for a settings panel header. */
export const SettingsPanelDescription = React.forwardRef<
  HTMLParagraphElement,
  React.ComponentPropsWithoutRef<"p">
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn("mt-1 max-w-110 text-xs leading-body text-text-3", className)}
    {...props}
  />
));
SettingsPanelDescription.displayName = "SettingsPanelDescription";

interface SettingsPanelGroupProps
  extends React.ComponentPropsWithoutRef<"div"> {
  variant?: SettingsPanelGroupVariant | undefined;
}

/** Rounded settings row group with default and danger-zone variants. */
export const SettingsPanelGroup = React.forwardRef<
  HTMLDivElement,
  SettingsPanelGroupProps
>(({ className, variant = "default", ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "rounded-xl border bg-surface",
      variant === "danger"
        ? "overflow-visible border-destructive/20"
        : "overflow-hidden border-border",
      className,
    )}
    {...props}
  />
));
SettingsPanelGroup.displayName = "SettingsPanelGroup";

interface SettingsPanelRowProps extends React.ComponentPropsWithoutRef<"div"> {
  controlFirstOnMobile?: boolean | undefined;
}

/** Responsive settings row; stacks on mobile and aligns controls right on desktop. */
export const SettingsPanelRow = React.forwardRef<
  HTMLDivElement,
  SettingsPanelRowProps
>(({ className, controlFirstOnMobile = false, ...props }, ref) => {
  const contextValue = React.useMemo(
    () => ({ controlFirstOnMobile }),
    [controlFirstOnMobile],
  );

  return (
    <SettingsPanelRowContext.Provider value={contextValue}>
      <div
        ref={ref}
        className={cn(
          "grid min-h-17 gap-4 border-border-1 border-b px-5.5 py-4.5 last:border-b-0 md:flex md:items-center md:justify-between md:gap-7",
          className,
        )}
        {...props}
      />
    </SettingsPanelRowContext.Provider>
  );
});
SettingsPanelRow.displayName = "SettingsPanelRow";

/** Text column for a settings row label and description. */
export const SettingsPanelRowContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<"div">
>(({ className, ...props }, ref) => {
  const { controlFirstOnMobile } = React.useContext(SettingsPanelRowContext);

  return (
    <div
      ref={ref}
      className={cn(
        controlFirstOnMobile
          ? "order-2 md:order-1 md:min-w-0 md:flex-1"
          : "md:min-w-0 md:flex-1",
        className,
      )}
      {...props}
    />
  );
});
SettingsPanelRowContent.displayName = "SettingsPanelRowContent";

type SettingsPanelRowLabelElement =
  | HTMLHeadingElement
  | HTMLLabelElement
  | HTMLSpanElement;

interface SettingsPanelRowLabelProps extends React.HTMLAttributes<HTMLElement> {
  as?: "h3" | "label" | "span" | undefined;
  htmlFor?: string | undefined;
}

/** Row label that can bind to a control with htmlFor. */
export const SettingsPanelRowLabel = React.forwardRef<
  SettingsPanelRowLabelElement,
  SettingsPanelRowLabelProps
>(({ as, children, className, htmlFor, ...props }, ref) => {
  const Component = as ?? (htmlFor ? "label" : "h3");
  const labelClassName = cn(
    "text-xs font-medium leading-normal text-foreground",
    className,
  );

  if (Component === "label") {
    return (
      <label
        ref={ref as React.ForwardedRef<HTMLLabelElement>}
        htmlFor={htmlFor}
        className={labelClassName}
        {...props}
      >
        {children}
      </label>
    );
  }

  if (Component === "span") {
    return (
      <span
        ref={ref as React.ForwardedRef<HTMLSpanElement>}
        className={labelClassName}
        {...props}
      >
        {children}
      </span>
    );
  }

  return (
    <h3
      ref={ref as React.ForwardedRef<HTMLHeadingElement>}
      className={labelClassName}
      {...props}
    >
      {children}
    </h3>
  );
});
SettingsPanelRowLabel.displayName = "SettingsPanelRowLabel";

/** Row description copy, usually referenced by aria-describedby. */
export const SettingsPanelRowDescription = React.forwardRef<
  HTMLParagraphElement,
  React.ComponentPropsWithoutRef<"p">
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn("mt-1 max-w-110 text-xs leading-body text-text-3", className)}
    {...props}
  />
));
SettingsPanelRowDescription.displayName = "SettingsPanelRowDescription";

interface SettingsPanelRowControlProps
  extends React.ComponentPropsWithoutRef<"div"> {
  controlClassName?: string | undefined;
  status?: React.ReactNode | undefined;
  statusClassName?: string | undefined;
}

/** Control column with optional inline save status positioning. */
export const SettingsPanelRowControl = React.forwardRef<
  HTMLDivElement,
  SettingsPanelRowControlProps
>((componentProps, ref) => {
  const {
    children,
    className,
    controlClassName,
    status,
    statusClassName,
    ...props
  } = componentProps;
  const { controlFirstOnMobile } = React.useContext(SettingsPanelRowContext);
  const hasControlShell =
    "status" in componentProps ||
    controlClassName !== undefined ||
    statusClassName !== undefined;

  return (
    <div
      ref={ref}
      className={cn(
        controlFirstOnMobile
          ? "order-1 w-full md:order-2 md:w-75 md:shrink-0"
          : "w-full md:w-75 md:shrink-0",
        className,
      )}
      {...props}
    >
      {hasControlShell ? (
        <div className="relative flex min-w-0 flex-col gap-2 md:flex-row md:items-start md:justify-end">
          {status ? (
            <div
              className={cn(
                "md:absolute md:top-0",
                statusClassName ?? "md:right-72",
              )}
            >
              {status}
            </div>
          ) : null}
          <div
            className={cn("w-full min-w-0", controlClassName ?? "md:max-w-70")}
          >
            {children}
          </div>
        </div>
      ) : (
        children
      )}
    </div>
  );
});
SettingsPanelRowControl.displayName = "SettingsPanelRowControl";

interface SettingsInlineStatusProps
  extends Omit<React.ComponentPropsWithoutRef<"div">, "children"> {
  children?: React.ReactNode | undefined;
  status: SettingsInlineStatusValue;
}

/** Polite inline save status used beside autosaving settings controls. */
export const SettingsInlineStatus = React.forwardRef<
  HTMLDivElement,
  SettingsInlineStatusProps
>(({ children, className, status, ...props }, ref) => {
  if (!status) return null;

  const isSaving = status === "saving";

  return (
    <div
      {...props}
      ref={ref}
      role="status"
      aria-live="polite"
      className={cn(
        "flex h-8 items-center gap-1 text-or font-medium",
        isSaving ? "text-text-3" : "animate-saved-pulse text-status-green-fg",
        className,
      )}
    >
      {isSaving ? (
        <Spinner aria-hidden="true" className="size-3" />
      ) : (
        <CheckIcon aria-hidden="true" className="size-2.5" />
      )}
      {children}
    </div>
  );
});
SettingsInlineStatus.displayName = "SettingsInlineStatus";
