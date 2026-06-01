import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Progress } from "@runsheet/ui/components/ui/progress";
import { cn } from "@runsheet/ui/lib/utils";
import { PlusIcon } from "lucide-react";
import { SettingsWorkspaceTopbar } from "@/components/layout/settings-workspace-topbar";

export const GuestlistsMainTopbar = ({
  activeCount,
  canCreate,
  hasGuestlists,
  limit,
  limitReached,
  onStartCreate,
}: {
  activeCount: number;
  canCreate: boolean;
  hasGuestlists: boolean;
  limit: number | null;
  limitReached: boolean;
  onStartCreate: () => void;
}) => {
  const t = useTranslation();
  return (
    <SettingsWorkspaceTopbar
      title={t("guestlists.title")}
      action={
        limit !== null || hasGuestlists ? (
          <div className="flex items-center gap-2">
            {limit !== null ? (
              <UsagePill
                current={activeCount}
                limit={limit}
                full={limitReached}
                className="hidden sm:flex"
              />
            ) : null}
            {hasGuestlists ? (
              <Button
                type="button"
                size="sm"
                disabled={!canCreate}
                onClick={onStartCreate}
              >
                <PlusIcon data-icon="inline-start" aria-hidden="true" />
                {t("guestlists.actions.newGuestlist")}
              </Button>
            ) : null}
          </div>
        ) : null
      }
    />
  );
};

const UsagePill = ({
  current,
  limit,
  full,
  className,
}: {
  current: number;
  limit: number;
  full: boolean;
  className?: string;
}) => {
  const t = useTranslation();
  return (
    <div
      className={cn(
        "flex h-9 items-center gap-3 rounded-lg border bg-surface px-3 text-sm",
        full
          ? "border-status-yellow/30 bg-status-yellow-soft text-status-yellow-fg"
          : "border-border text-text-2",
        className,
      )}
    >
      <Progress
        value={Math.min(100, (current / Math.max(limit, 1)) * 100)}
        className="h-1.5 w-14"
      />
      <span className="font-medium">
        {t("guestlists.plan.usage", { current, limit })}
      </span>
    </div>
  );
};
