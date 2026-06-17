import { Button } from "@runsheet/ui/components/ui/button";
import { PlusIcon, UserPlusIcon } from "lucide-react";
import { Surface } from "../attendee-detail-page-blocks";

export const EmptyState = ({
  label,
  actionLabel,
  icon = "plus",
  onAction,
}: {
  label: string;
  actionLabel: string;
  icon?: "plus" | "user-plus";
  onAction?: (() => void) | undefined;
}) => (
  <Surface>
    <div className="flex items-center justify-between gap-3 px-3.5 py-3.5">
      <span className="text-text-3 text-xs">{label}</span>
      <Button size="xs" variant="outline" onClick={onAction}>
        {icon === "user-plus" ? (
          <UserPlusIcon className="size-3" aria-hidden="true" />
        ) : (
          <PlusIcon className="size-3" aria-hidden="true" />
        )}
        {actionLabel}
      </Button>
    </div>
  </Surface>
);
