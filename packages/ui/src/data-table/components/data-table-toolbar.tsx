import { SearchIcon } from "lucide-react";
import type * as React from "react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "../../components/ui/input-group";
import { Kbd } from "../../components/ui/kbd";
import { cn } from "../../lib/utils";

/** Toolbar slot for search, tabs, filter, sort, and display controls. */
export const Toolbar = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="data-table-toolbar"
    className={cn("flex min-w-0 flex-col gap-2 md:flex-row", className)}
    {...props}
  />
);

/** Search input primitive for controlled table/list state. */
export const SearchInput = ({
  className,
  containerClassName,
  shortcut = "/",
  ...props
}: React.ComponentProps<"input"> & {
  containerClassName?: string | undefined;
  shortcut?: string | null | undefined;
}) => (
  <InputGroup
    data-slot="data-table-search"
    className={cn("h-9 rounded-md bg-surface shadow-none", containerClassName)}
  >
    <InputGroupAddon align="inline-start">
      <SearchIcon aria-hidden="true" />
    </InputGroupAddon>
    <InputGroupInput type="search" className={className} {...props} />
    {shortcut ? (
      <InputGroupAddon align="inline-end" className="hidden sm:flex">
        <Kbd>{shortcut}</Kbd>
      </InputGroupAddon>
    ) : null}
  </InputGroup>
);

/** Horizontal tab/filter slot; callers provide links or tab triggers. */
export const Tabs = ({ className, ...props }: React.ComponentProps<"nav">) => (
  <nav
    data-slot="data-table-tabs"
    className={cn("flex min-w-0 gap-1 overflow-x-auto", className)}
    {...props}
  />
);
