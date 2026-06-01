import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@runsheet/ui/components/ui/sheet";
import { FilterIcon } from "lucide-react";
import { ActivityFilterControls } from "@/modules/workspaces/activity/components/activity-filter-bar";
import type { ActorOption } from "@/modules/workspaces/activity/components/activity-row";
import type { WorkspaceActivityFilters } from "@/modules/workspaces/activity/lib/activity-feed";

export const ActivityFilterSheet = ({
  actorOptions,
  filters,
  onFiltersChange,
  onOpenChange,
  open,
}: {
  actorOptions: readonly ActorOption[];
  filters: WorkspaceActivityFilters;
  onFiltersChange: (filters: WorkspaceActivityFilters) => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}) => {
  const t = useTranslation();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger
        render={<Button variant="outline" size="sm" className="h-8" />}
      >
        <FilterIcon data-icon="inline-start" aria-hidden="true" />
        {t("workspaceActivity.filters.mobile")}
      </SheetTrigger>
      <SheetContent side="bottom" className="rounded-t-2xl p-0">
        <SheetHeader>
          <SheetTitle>{t("workspaceActivity.filters.mobile")}</SheetTitle>
        </SheetHeader>
        <div className="grid gap-3 p-4">
          <ActivityFilterControls
            fullWidth
            actorOptions={actorOptions}
            filters={filters}
            onFiltersChange={onFiltersChange}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
};
