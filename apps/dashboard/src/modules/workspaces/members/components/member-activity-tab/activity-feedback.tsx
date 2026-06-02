import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { ClockIcon } from "lucide-react";

export const MemberActivityError = ({ onRetry }: { onRetry: () => void }) => {
  const t = useTranslation();
  return (
    <div className="px-5 pt-1 pb-3">
      <AlertMessage title={t("members.activity.errorTitle")}>
        {t("members.errors.generic")}
      </AlertMessage>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-2"
        onClick={onRetry}
      >
        {t("members.list.retry")}
      </Button>
    </div>
  );
};

export const MemberActivityEmpty = () => {
  const t = useTranslation();
  return (
    <div className="flex flex-col items-center px-5 py-14 text-center">
      <div className="mb-3 flex size-11 items-center justify-center rounded-[10px] border border-border-2 bg-surface-2 text-text-2">
        <ClockIcon className="size-4" aria-hidden="true" />
      </div>
      <p className="text-xs text-text-3">{t("members.activity.empty")}</p>
    </div>
  );
};

const MEMBER_ACTIVITY_SKELETON_KEYS = ["a", "b", "c", "d"] as const;

export const MemberActivitySkeleton = () => (
  <div className="flex flex-col">
    {MEMBER_ACTIVITY_SKELETON_KEYS.map((key) => (
      <div
        key={key}
        className="grid grid-cols-[14px_minmax(0,1fr)_auto] items-center gap-2.5 border-border-1 border-b px-5 py-2"
      >
        <span className="size-2.5 animate-pulse rounded-sm bg-muted" />
        <div className="space-y-1.5">
          <span className="block h-2 w-3/4 animate-pulse rounded bg-muted" />
          <span className="block h-2 w-2/5 animate-pulse rounded bg-muted" />
        </div>
        <span className="block h-2 w-8 animate-pulse rounded bg-muted" />
      </div>
    ))}
  </div>
);
