import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { cn } from "@runsheet/ui/lib/utils";

export type SaveState = "idle" | "dirty" | "saving" | "saved" | "error";

const DOT_CLASS: Record<SaveState, string> = {
  idle: "bg-transparent",
  dirty: "bg-status-yellow",
  saving: "bg-status-blue",
  saved: "bg-status-green",
  error: "bg-status-red",
};

export const TemplateSaveBar = ({
  state,
  onCancel,
  onSave,
  canSave,
}: {
  state: SaveState;
  onCancel: () => void;
  onSave: () => void;
  canSave: boolean;
}) => {
  const t = useTranslation();
  const message: Record<SaveState, string> = {
    idle: "",
    dirty: t("templates.save.unsaved"),
    saving: t("templates.save.saving"),
    saved: t("templates.save.saved"),
    error: t("templates.save.error"),
  };
  const saving = state === "saving";
  const saveDisabled =
    !canSave || saving || state === "idle" || state === "saved";

  return (
    <div className="flex shrink-0 items-center justify-between gap-3 border-border-1 border-t bg-surface px-4 py-2">
      <div className="flex min-w-0 flex-col gap-0.5">
        {state === "idle" ? null : (
          <div className="flex items-center gap-2 text-text-2 text-xs">
            {saving ? (
              <Spinner className="size-3 text-status-blue" />
            ) : (
              <span className={cn("size-2 rounded-full", DOT_CLASS[state])} />
            )}
            {message[state]}
          </div>
        )}
        <span className="truncate text-text-3 text-xxs">
          {t("templates.save.savedAsJson")}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={saving}
          onClick={onCancel}
        >
          {t("templates.actions.cancel")}
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={saveDisabled}
          onClick={onSave}
        >
          {saving ? (
            <Spinner className="size-3.5" data-icon="inline-start" />
          ) : null}
          {saving ? t("templates.save.saving") : t("templates.actions.save")}
        </Button>
      </div>
    </div>
  );
};
