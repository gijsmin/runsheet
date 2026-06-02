import { useMediaQuery } from "../../hooks/use-media-query";
import { cn } from "../../lib/utils";
import { resolveGeneratedTableRenderPlan } from "../lib/render-plan";
import type { DataTableInstance } from "../lib/types";
import { getGridTemplateColumns } from "./data-table-helpers";
import { Skeleton } from "./data-table-skeleton";
import {
  GeneratedDesktopTable,
  VirtualizedDesktopTable,
} from "./generated-desktop-table";
import {
  GeneratedMobileList,
  VirtualizedMobileList,
} from "./generated-mobile-list";

/** Generated table renderer for configured DataTable instances. */
export const GeneratedTable = <TRow, TSort extends string>({
  instance,
  className,
}: {
  instance: DataTableInstance<TRow, TSort>;
  className?: string | undefined;
}) => {
  const isDesktopViewport = useMediaQuery("(min-width: 768px)");

  if (instance.error) return null;
  const renderPlan = resolveGeneratedTableRenderPlan({
    hasError: instance.error !== null && instance.error !== undefined,
    isInitialLoading: instance.isInitialLoading,
    hasMobileRow: Boolean(instance.mobileRow),
    virtualized: instance.virtualization?.enabled === true,
    isDesktopViewport,
  });

  if (renderPlan.kind === "none") return null;
  if (renderPlan.kind === "skeleton") {
    return <Skeleton className={className} />;
  }

  const gridTemplateColumns = getGridTemplateColumns(instance.columns);

  if (renderPlan.kind === "responsive") {
    return (
      <>
        {renderPlan.mobile === "virtualized-mobile" ? (
          <VirtualizedMobileList
            instance={instance}
            className={className}
            loadMoreEnabled={renderPlan.mobileLoadMoreEnabled}
          />
        ) : (
          <GeneratedMobileList instance={instance} className={className} />
        )}
        {renderPlan.desktop === "virtualized-desktop" ? (
          <VirtualizedDesktopTable
            instance={instance}
            className={cn("hidden md:block", className)}
            gridTemplateColumns={gridTemplateColumns}
            loadMoreEnabled={renderPlan.desktopLoadMoreEnabled}
          />
        ) : (
          <GeneratedDesktopTable
            instance={instance}
            className={cn("hidden md:block", className)}
            gridTemplateColumns={gridTemplateColumns}
          />
        )}
      </>
    );
  }

  return renderPlan.desktop === "virtualized-desktop" ? (
    <VirtualizedDesktopTable
      instance={instance}
      className={className}
      gridTemplateColumns={gridTemplateColumns}
    />
  ) : (
    <GeneratedDesktopTable
      instance={instance}
      className={className}
      gridTemplateColumns={gridTemplateColumns}
    />
  );
};
