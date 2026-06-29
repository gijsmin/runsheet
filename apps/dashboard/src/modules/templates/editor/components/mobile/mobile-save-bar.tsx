import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { cn } from "@runsheet/ui/lib/utils";

/** Matches the form's `SaveState` (kept inline so the chrome doesn't import the
 *  form). */
export type MobileSaveState = "idle" | "dirty" | "saving" | "saved" | "error";

const DOT: Record<MobileSaveState, string> = {
  idle: "bg-transparent",
  dirty: "bg-status-yellow",
  saving: "bg-status-blue",
  saved: "bg-status-green",
  error: "bg-status-red",
};

/**
 * Mobile sticky save bar — a dark pill above the safe area showing the real save
 * state + Discard/Save, driven by `TemplateEditorForm`'s single `saveState` (no
 * second save state). Floats only when there's something to act on.
 */
export const MobileSaveBar = ({
  state,
  canSave,
  onDiscard,
  onSave,
}: {
  state: MobileSaveState;
  canSave: boolean;
  onDiscard?: () => void;
  onSave?: () => void;
}) => {
  const t = useTranslation();
  if (state === "idle" || state === "saved") return null;
  const saving = state === "saving";
  const message = saving
    ? t("templates.save.saving")
    : state === "error"
      ? t("templates.save.error")
      : t("templates.save.unsaved");
  return (
    <div className="sticky inset-x-0 bottom-0 shrink-0 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center justify-between gap-3 rounded-xl bg-foreground px-4 py-2.5 text-background">
        <span className="flex items-center gap-2 text-xs">
          {saving ? (
            <Spinner className="size-3" />
          ) : (
            <span
              className={cn("size-2 rounded-full", DOT[state])}
              aria-hidden="true"
            />
          )}
          {message}
        </span>
        <span className="flex items-center gap-1">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={saving}
            className="h-8 text-background hover:bg-white/10 hover:text-background"
            onClick={onDiscard}
          >
            {t("templates.actions.cancel")}
          </Button>
          <Button
            type="button"
            size="sm"
            className="h-8"
            disabled={!canSave || saving}
            onClick={onSave}
          >
            {t("templates.actions.save")}
          </Button>
        </span>
      </div>
    </div>
  );
};
