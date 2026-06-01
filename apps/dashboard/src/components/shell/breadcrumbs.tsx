import { useTranslation } from "@runsheet/i18n";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@runsheet/ui/components/ui/breadcrumb";
import { Link } from "@tanstack/react-router";
import { Fragment } from "react";
import { APP_TITLE } from "@/components/shell/route-shell/resolver";
import type { RouteShellCrumb } from "@/components/shell/route-shell/types";

type ShellBreadcrumbsProps = {
  breadcrumbs: readonly RouteShellCrumb[];
};

/** Compact route-owned breadcrumbs for the dashboard topbar. */
export const ShellBreadcrumbs = ({ breadcrumbs }: ShellBreadcrumbsProps) => {
  const t = useTranslation();
  const crumbs =
    breadcrumbs.length > 0 ? breadcrumbs : ([{ label: APP_TITLE }] as const);

  return (
    <Breadcrumb aria-label={t("shell.breadcrumbs.label")} className="min-w-0">
      <BreadcrumbList className="min-w-0 flex-nowrap gap-1.5 leading-none sm:gap-1.5">
        {crumbs.map((crumb, index) => {
          const current = index === crumbs.length - 1;
          return (
            <Fragment key={`${crumb.label}-${index}`}>
              <ShellBreadcrumbItem crumb={crumb} current={current} />
              {!current && (
                <BreadcrumbSeparator className="shrink-0 text-text-4" />
              )}
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
};

const ShellBreadcrumbItem = ({
  crumb,
  current,
}: {
  crumb: RouteShellCrumb;
  current: boolean;
}) => (
  <BreadcrumbItem className="min-w-0">
    {crumb.to && !current ? (
      <BreadcrumbLink
        render={
          <Link
            to={crumb.to}
            {...(crumb.params ? { params: crumb.params } : {})}
          />
        }
        className="min-w-0 truncate text-muted-foreground hover:text-foreground"
      >
        {crumb.label}
      </BreadcrumbLink>
    ) : current ? (
      <BreadcrumbPage className="min-w-0 truncate font-medium">
        {crumb.label}
      </BreadcrumbPage>
    ) : (
      <span className="min-w-0 truncate text-muted-foreground">
        {crumb.label}
      </span>
    )}
  </BreadcrumbItem>
);
