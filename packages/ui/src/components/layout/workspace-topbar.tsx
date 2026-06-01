import { XIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "../../lib/utils";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "../ui/breadcrumb";
import { Button } from "../ui/button";
import { SidebarTrigger } from "../ui/sidebar";

export type WorkspaceBreadcrumb = {
  label: string;
  href?: string;
};

type WorkspaceBreadcrumbsProps = {
  items: [WorkspaceBreadcrumb] | [WorkspaceBreadcrumb, WorkspaceBreadcrumb];
};

/** Compact, router-free breadcrumbs for a workspace pane topbar. Capped at two
 *  entries by the type; the last is the current page. Links use a plain `href`
 *  so the UI package stays router-agnostic. */
export const WorkspaceBreadcrumbs = ({ items }: WorkspaceBreadcrumbsProps) => (
  <Breadcrumb className="min-w-0">
    <BreadcrumbList className="min-w-0 flex-nowrap gap-1.5 leading-none sm:gap-1.5">
      {items.map((crumb, index) => {
        const current = index === items.length - 1;
        return (
          <Fragment key={`${crumb.label}-${index}`}>
            <BreadcrumbItem className="min-w-0">
              {current ? (
                <BreadcrumbPage className="min-w-0 truncate font-medium">
                  {crumb.label}
                </BreadcrumbPage>
              ) : crumb.href ? (
                <BreadcrumbLink
                  href={crumb.href}
                  className="min-w-0 truncate text-muted-foreground hover:text-foreground"
                >
                  {crumb.label}
                </BreadcrumbLink>
              ) : (
                <span className="min-w-0 truncate text-muted-foreground">
                  {crumb.label}
                </span>
              )}
            </BreadcrumbItem>
            {current ? null : (
              <BreadcrumbSeparator className="shrink-0 text-text-4" />
            )}
          </Fragment>
        );
      })}
    </BreadcrumbList>
  </Breadcrumb>
);

type WorkspaceCloseButtonProps = {
  onClick: () => void;
  /** Accessible label (caller-supplied copy). */
  label: string;
  className?: string;
};

/** Close affordance for a detail pane. Carries a stable `data-component` so it
 *  is selectable independently of its localized `aria-label`. */
export const WorkspaceCloseButton = ({
  onClick,
  label,
  className,
}: WorkspaceCloseButtonProps) => (
  <Button
    type="button"
    variant="ghost"
    size="icon-sm"
    data-component="WorkspaceCloseButton"
    className={cn("shrink-0 text-text-3 hover:text-foreground", className)}
    onClick={onClick}
    aria-label={label}
  >
    <XIcon aria-hidden="true" />
  </Button>
);

type WorkspacePaneTopbarProps = {
  breadcrumbs?:
    | [WorkspaceBreadcrumb]
    | [WorkspaceBreadcrumb, WorkspaceBreadcrumb];
  title?: ReactNode;
  action?: ReactNode;
  showSidebarTrigger?: boolean;
  /** aria-label override for the mobile sidebar trigger (it has a built-in
   *  sr-only name otherwise). */
  sidebarTriggerLabel?: string;
  /** Pass `onClose` together with `closeLabel` to render a close button (e.g.
   *  for a detail pane). The button only renders when both are provided so the
   *  icon button always has an accessible name. */
  onClose?: () => void;
  closeLabel?: string;
  className?: string;
};

/** Topbar shared by the main and detail panes. The main pane passes
 *  `showSidebarTrigger` + `breadcrumbs` + an optional `action`; a detail pane
 *  passes `title`/`onClose`. Generic — it knows nothing about any domain. */
export const WorkspacePaneTopbar = ({
  breadcrumbs,
  title,
  action,
  onClose,
  closeLabel,
  showSidebarTrigger,
  sidebarTriggerLabel,
  className,
}: WorkspacePaneTopbarProps) => (
  <header
    data-component="WorkspacePaneTopbar"
    className={cn(
      "sticky top-0 z-20 flex h-11 shrink-0 items-center gap-2 border-b border-border-1 bg-canvas px-3 md:px-5",
      className,
    )}
  >
    <div className="flex min-w-0 items-center gap-2">
      {showSidebarTrigger ? (
        <SidebarTrigger
          aria-label={sidebarTriggerLabel}
          className="md:hidden"
        />
      ) : null}
      {breadcrumbs ? (
        <WorkspaceBreadcrumbs items={breadcrumbs} />
      ) : title ? (
        <div className="min-w-0 truncate font-medium text-sm">{title}</div>
      ) : null}
    </div>
    {action || (onClose && closeLabel) ? (
      <div className="ml-auto flex shrink-0 items-center gap-1">
        {action}
        {onClose && closeLabel ? (
          <WorkspaceCloseButton onClick={onClose} label={closeLabel} />
        ) : null}
      </div>
    ) : null}
  </header>
);
