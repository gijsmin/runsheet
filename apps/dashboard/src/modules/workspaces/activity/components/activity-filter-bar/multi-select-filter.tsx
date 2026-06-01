import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { cn } from "@runsheet/ui/lib/utils";
import { ChevronDownIcon } from "lucide-react";
import type { ReactNode, Ref } from "react";
import { toggleWorkspaceActivityFilterValue } from "@/modules/workspaces/activity/lib/activity-filter-controls";

export const MultiSelectFilter = ({
  className,
  emptyLabel,
  icon,
  label,
  triggerRef,
  values,
  options,
  onValuesChange,
}: {
  className?: string | undefined;
  emptyLabel: string;
  icon: ReactNode;
  label: string;
  triggerRef?: Ref<HTMLButtonElement> | undefined;
  values: readonly string[];
  options: readonly { value: string; label: string }[];
  onValuesChange: (values: string[]) => void;
}) => (
  <DropdownMenu>
    <DropdownMenuTrigger
      render={
        <Button
          ref={triggerRef}
          type="button"
          variant="outline"
          size="sm"
          className={cn(
            "h-8 justify-start rounded-lg border-border-2 bg-surface px-2.5 text-text-2 text-xs shadow-xs",
            values.length > 0 &&
              "border-brand/30 bg-brand-soft text-brand-soft-fg hover:bg-brand-soft",
            className,
          )}
        />
      }
    >
      <span className="flex size-4 shrink-0 items-center justify-center [&_svg]:size-3.5">
        {icon}
      </span>
      <span className="min-w-0 truncate">{label}</span>
      {values.length > 0 ? (
        <span className="grid size-[18px] place-items-center rounded-md bg-brand font-semibold text-or text-primary-foreground">
          {values.length}
        </span>
      ) : null}
      <ChevronDownIcon className="ml-0.5 size-3.5 text-text-4" />
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start" className="w-64 rounded-xl p-1.5">
      <DropdownMenuGroup>
        <DropdownMenuLabel>{label}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {options.length === 0 ? (
          <div className="px-2 py-2 text-text-3 text-xs">{emptyLabel}</div>
        ) : (
          options.map((option) => (
            <DropdownMenuCheckboxItem
              key={option.value}
              checked={values.includes(option.value)}
              className="rounded-lg px-2 py-1.5 text-xs"
              onCheckedChange={() => {
                onValuesChange(
                  toggleWorkspaceActivityFilterValue(values, option.value),
                );
              }}
            >
              <span className="truncate">{option.label}</span>
            </DropdownMenuCheckboxItem>
          ))
        )}
      </DropdownMenuGroup>
    </DropdownMenuContent>
  </DropdownMenu>
);
