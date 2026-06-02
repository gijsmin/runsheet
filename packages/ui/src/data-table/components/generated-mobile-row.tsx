import { cn } from "../../lib/utils";
import { getGeneratedMobileRowBaseClassName } from "../lib/mobile-row-class";
import { resolveDataTableRowRenderProps } from "../lib/row-render-props";
import type { DataTableInstance } from "../lib/types";
import { buildVirtualRowStyle } from "../lib/virtual-row-style";
import { useDataTableRootContext } from "./data-table-context";

export const GeneratedMobileRow = <TRow, TSort extends string>({
  row,
  rowIndex,
  instance,
}: {
  row: TRow;
  rowIndex: number;
  instance: DataTableInstance<TRow, TSort>;
}) => {
  const rowProps = instance.getRowProps?.(row) ?? {};
  const { Component, className, style, restRowProps } =
    resolveDataTableRowRenderProps({
      rowComponent: instance.rowComponent,
      rowProps,
    });
  const { variant } = useDataTableRootContext();

  return (
    <Component
      {...restRowProps}
      role="listitem"
      data-slot="data-table-mobile-row"
      className={cn(
        getGeneratedMobileRowBaseClassName({ variant, virtualized: false }),
        instance.mobileRowClassName,
        className,
      )}
      style={style}
    >
      {instance.mobileRow?.({ row, rowIndex })}
    </Component>
  );
};

export const VirtualMobileRow = <TRow, TSort extends string>({
  row,
  rowIndex,
  instance,
  start,
  measureElement,
}: {
  row: TRow;
  rowIndex: number;
  instance: DataTableInstance<TRow, TSort>;
  start: number;
  measureElement: (node: HTMLElement | null) => void;
}) => {
  const rowProps = instance.getRowProps?.(row) ?? {};
  const { Component, className, style, restRowProps } =
    resolveDataTableRowRenderProps({
      rowComponent: instance.rowComponent,
      rowProps,
    });
  const { variant } = useDataTableRootContext();

  return (
    <Component
      {...restRowProps}
      ref={measureElement}
      role="listitem"
      data-slot="data-table-mobile-row"
      data-index={rowIndex}
      className={cn(
        getGeneratedMobileRowBaseClassName({ variant, virtualized: true }),
        instance.mobileRowClassName,
        className,
      )}
      style={buildVirtualRowStyle({ start, style })}
    >
      {instance.mobileRow?.({ row, rowIndex })}
    </Component>
  );
};
