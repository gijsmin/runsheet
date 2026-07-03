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
export const SettingsPanel = ({
  className,
  ref,
  ...props
}: React.ComponentPropsWithoutRef<"section"> & {
  ref?: React.Ref<HTMLElement>;
}) => (
  <section
    ref={ref}
    className={cn("flex flex-col gap-4", className)}
    {...props}
  />
);

/** Header area for a settings panel title and optional description. */
export const SettingsPanelHeader = ({
  className,
  ref,
  ...props
}: React.ComponentPropsWithoutRef<"div"> & {
  ref?: React.Ref<HTMLDivElement>;
}) => <div ref={ref} className={className} {...props} />;

/** Compact settings panel title. */
export const SettingsPanelTitle = ({
  className,
  ref,
  ...props
}: React.ComponentPropsWithoutRef<"h2"> & {
  ref?: React.Ref<HTMLHeadingElement>;
}) => (
  <h2
    ref={ref}
    className={cn(
      "text-xs font-medium leading-wide text-foreground",
      className,
    )}
    {...props}
  />
);

/** Optional supporting copy for a settings panel header. */
export const SettingsPanelDescription = ({
  className,
  ref,
  ...props
}: React.ComponentPropsWithoutRef<"p"> & {
  ref?: React.Ref<HTMLParagraphElement>;
}) => (
  <p
    ref={ref}
    className={cn("mt-1 max-w-110 text-xs leading-body text-text-3", className)}
    {...props}
  />
);

interface SettingsPanelGroupProps
  extends React.ComponentPropsWithoutRef<"div"> {
  variant?: SettingsPanelGroupVariant | undefined;
}

/** Rounded settings row group with default and danger-zone variants. */
export const SettingsPanelGroup = ({
  className,
  variant = "default",
  ref,
  ...props
}: SettingsPanelGroupProps & { ref?: React.Ref<HTMLDivElement> }) => (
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
);

interface SettingsPanelRowProps extends React.ComponentPropsWithoutRef<"div"> {
  controlFirstOnMobile?: boolean | undefined;
}

/** Responsive settings row; stacks on mobile and aligns controls right on desktop. */
export const SettingsPanelRow = ({
  className,
  controlFirstOnMobile = false,
  ref,
  ...props
}: SettingsPanelRowProps & { ref?: React.Ref<HTMLDivElement> }) => {
  const contextValue = React.useMemo(
    () => ({ controlFirstOnMobile }),
    [controlFirstOnMobile],
  );

  return (
    <SettingsPanelRowContext value={contextValue}>
      <div
        ref={ref}
        className={cn(
          "grid min-h-17 gap-4 border-border-1 border-b px-5.5 py-4.5 last:border-b-0 md:flex md:items-center md:justify-between md:gap-7",
          className,
        )}
        {...props}
      />
    </SettingsPanelRowContext>
  );
};

/** Text column for a settings row label and description. */
export const SettingsPanelRowContent = ({
  className,
  ref,
  ...props
}: React.ComponentPropsWithoutRef<"div"> & {
  ref?: React.Ref<HTMLDivElement>;
}) => {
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
};

type SettingsPanelRowLabelElement =
  | HTMLHeadingElement
  | HTMLLabelElement
  | HTMLSpanElement;

interface SettingsPanelRowLabelProps extends React.HTMLAttributes<HTMLElement> {
  as?: "h3" | "label" | "span" | undefined;
  htmlFor?: string | undefined;
}

/** Row label that can bind to a control with htmlFor. */
export const SettingsPanelRowLabel = ({
  as,
  children,
  className,
  htmlFor,
  ref,
  ...props
}: SettingsPanelRowLabelProps & {
  ref?: React.Ref<SettingsPanelRowLabelElement>;
}) => {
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
};

/** Row description copy, usually referenced by aria-describedby. */
export const SettingsPanelRowDescription = ({
  className,
  ref,
  ...props
}: React.ComponentPropsWithoutRef<"p"> & {
  ref?: React.Ref<HTMLParagraphElement>;
}) => (
  <p
    ref={ref}
    className={cn("mt-1 max-w-110 text-xs leading-body text-text-3", className)}
    {...props}
  />
);

interface SettingsPanelRowControlProps
  extends React.ComponentPropsWithoutRef<"div"> {
  controlClassName?: string | undefined;
  status?: React.ReactNode | undefined;
  statusClassName?: string | undefined;
}

/** Control column with optional inline save status positioning. */
export const SettingsPanelRowControl = (
  componentProps: SettingsPanelRowControlProps & {
    ref?: React.Ref<HTMLDivElement>;
  },
) => {
  const {
    children,
    className,
    controlClassName,
    status,
    statusClassName,
    ref,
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
};

interface SettingsInlineStatusProps
  extends Omit<React.ComponentPropsWithoutRef<"div">, "children"> {
  children?: React.ReactNode | undefined;
  status: SettingsInlineStatusValue;
}

/** Polite inline save status used beside autosaving settings controls. */
export const SettingsInlineStatus = ({
  children,
  className,
  status,
  ref,
  ...props
}: SettingsInlineStatusProps & { ref?: React.Ref<HTMLDivElement> }) => {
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
};
