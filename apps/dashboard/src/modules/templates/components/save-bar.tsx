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

/**
 * Floating save affordance: a dark pill centered over the canvas bottom that
 * surfaces only when there is something to act on (dirty / saving / error). When
 * the document is clean the top-bar "All changes saved" indicator carries the
 * state instead, so the canvas stays uncluttered.
 */
export const TemplateSaveBar = ({
  state,
  onCancel,
  onSave,
  canSave,
  unsavedCount = 0,
}: {
  state: SaveState;
  onCancel: () => void;
  onSave: () => void;
  canSave: boolean;
  /** Number of dirty areas (content / style / subject / metadata) — shown as
   *  "1 unsaved change" / "N unsaved changes". */
  unsavedCount?: number;
}) => {
  const t = useTranslation();
  if (state === "idle" || state === "saved") return null;
  const saving = state === "saving";
  const dirtyMessage =
    unsavedCount === 1
      ? t("templates.save.unsavedOne")
      : unsavedCount > 1
        ? t("templates.save.unsavedMany", { count: unsavedCount })
        : t("templates.save.unsaved");
  const message: Record<SaveState, string> = {
    idle: "",
    dirty: dirtyMessage,
    saving: t("templates.save.saving"),
    saved: "",
    error: t("templates.save.error"),
  };

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center px-4 pb-4">
      <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-foreground py-1.5 pr-1.5 pl-3.5 text-background shadow-lg ring-1 ring-black/5">
        <span className="flex items-center gap-2 pr-1.5 text-xs">
          {saving ? (
            <Spinner className="size-3 text-background" />
          ) : (
            <span className={cn("size-2 rounded-full", DOT_CLASS[state])} />
          )}
          {message[state]}
        </span>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={saving}
          onClick={onCancel}
          className="h-7 rounded-full px-3 text-background/80 hover:bg-background/10 hover:text-background"
        >
          {t("templates.actions.discard")}
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={!canSave || saving}
          onClick={onSave}
          className="h-7 rounded-full px-3.5"
        >
          {saving ? (
            <Spinner className="size-3.5" data-icon="inline-start" />
          ) : null}
          {t("templates.actions.save")}
        </Button>
      </div>
    </div>
  );
};
