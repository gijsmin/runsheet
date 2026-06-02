import type * as React from "react";
import type { DataTableRowRenderProps } from "./types";

export const resolveDataTableRowRenderProps = ({
  rowComponent,
  rowProps,
}: {
  rowComponent: React.ElementType | undefined;
  rowProps: DataTableRowRenderProps;
}) => {
  const { as: rowAs, className, style, ...restRowProps } = rowProps;

  return {
    Component: rowAs ?? rowComponent ?? "div",
    className,
    style,
    restRowProps,
  };
};
