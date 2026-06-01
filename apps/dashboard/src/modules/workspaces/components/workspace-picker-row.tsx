import { Badge } from "@runsheet/ui/components/ui/badge";
import { cn } from "@runsheet/ui/lib/utils";
import { CheckIcon } from "lucide-react";
import { WorkspaceAvatar } from "@/components/data-display/workspace-avatar";
import type { WorkspaceSelectionMembership } from "@/modules/workspaces/lib/workspace-selection";

type Props = {
  membership: WorkspaceSelectionMembership & {
    workspace: WorkspaceSelectionMembership["workspace"] & {
      id: string;
    };
    role: {
      name: string;
    };
  };
  selected: boolean;
  onSelect: (slug: string) => void;
  asRadio?: boolean | undefined;
  badgeLabel?: string | undefined;
  trailingLabel?: string | undefined;
};

/** Tappable workspace picker row with avatar, role, and selected state. */
export const WorkspacePickerRow = ({
  membership,
  selected,
  onSelect,
  asRadio = true,
  badgeLabel,
  trailingLabel,
}: Props) => (
  <button
    type="button"
    {...(asRadio ? { role: "radio", "aria-checked": selected } : {})}
    className={cn(
      "flex min-h-16 w-full items-center gap-3 rounded-lg border bg-card px-3 text-left transition-colors",
      "hover:bg-hover focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-brand-soft focus-visible:outline-none",
      selected
        ? "border-primary bg-primary/10 text-foreground"
        : "border-border text-foreground",
    )}
    onClick={() => onSelect(membership.workspace.slug)}
  >
    <WorkspaceAvatar workspace={membership.workspace} size="lg" />
    <span className="min-w-0 flex-1">
      <span className="block truncate text-sm font-medium">
        {membership.workspace.name}
      </span>
      {badgeLabel ? (
        <Badge
          variant="secondary"
          className="mt-1 border-status-yellow/30 bg-status-yellow-soft text-status-yellow-fg"
        >
          {badgeLabel}
        </Badge>
      ) : null}
      <span
        className={cn(
          "block truncate text-xs",
          selected ? "text-primary" : "text-text-3",
        )}
      >
        {membership.role.name}
      </span>
    </span>
    {trailingLabel ? (
      <span className="shrink-0 text-xs font-medium text-primary">
        {trailingLabel}
      </span>
    ) : null}
    {selected && <CheckIcon className="text-primary" aria-hidden="true" />}
  </button>
);
