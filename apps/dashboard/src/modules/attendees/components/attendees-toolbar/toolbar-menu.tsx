import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { ChevronDownIcon } from "lucide-react";
import type { ReactNode } from "react";

type ToolbarMenuProps = {
  icon: ReactNode;
  label: string;
  value: string;
  children: ReactNode;
};

/** Renders a compact toolbar dropdown for sort, group, and display controls. */
export const ToolbarMenu = ({
  icon,
  label,
  value,
  children,
}: ToolbarMenuProps) => (
  <DropdownMenu>
    <DropdownMenuTrigger
      render={
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 rounded-lg px-2 text-xs text-text-2"
        />
      }
    >
      <span className="flex size-4 shrink-0 items-center justify-center text-text-3 [&_svg]:size-3.5">
        {icon}
      </span>
      <span className="hidden text-text-3 sm:inline">{label}</span>
      <span className="max-w-28 truncate font-medium text-foreground">
        {value}
      </span>
      <ChevronDownIcon data-icon="inline-end" aria-hidden="true" />
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start" className="w-48 p-1.5">
      <DropdownMenuLabel>{label}</DropdownMenuLabel>
      {children}
    </DropdownMenuContent>
  </DropdownMenu>
);
