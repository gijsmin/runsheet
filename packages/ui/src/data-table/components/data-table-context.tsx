import { createContext, useContext } from "react";
import type { DataTableInstance, DataTableVariant } from "../lib/types";

type DataTableContextValue = {
  instance: unknown;
  variant: DataTableVariant;
};

export const DataTableRootContext = createContext<unknown>(null);

/** Reads the current data-table root context from the nearest Root provider. */
export const useDataTableRootContext = (): DataTableContextValue => {
  const context = useContext(DataTableRootContext);
  if (!context) {
    throw new Error("DataTable context is missing. Wrap this in Root.");
  }
  return context as DataTableContextValue;
};

/** Reads the current data-table root context when a provider is present. */
export const useOptionalDataTableRootContext =
  (): DataTableContextValue | null =>
    useContext(DataTableRootContext) as DataTableContextValue | null;

/** Reads the current data-table instance from the nearest Root provider. */
export const useDataTableInstanceContext = <
  TRow,
  TSort extends string = string,
>(): DataTableInstance<TRow, TSort> => {
  const context = useDataTableRootContext();
  return context.instance as unknown as DataTableInstance<TRow, TSort>;
};

/** Reads the current data-table instance when a provider is present. */
export const useOptionalDataTableInstanceContext = <
  TRow,
  TSort extends string = string,
>(): DataTableInstance<TRow, TSort> | null =>
  (useOptionalDataTableRootContext()?.instance ??
    null) as unknown as DataTableInstance<TRow, TSort> | null;
