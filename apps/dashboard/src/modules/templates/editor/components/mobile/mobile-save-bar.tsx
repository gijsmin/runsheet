import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";

/**
 * Mobile sticky save bar — a dark pill above the safe area showing the unsaved
 * count + Discard/Save. Presentational chrome; the real dirty/save state is
 * owned by `TemplateEditorForm` (wired in Phase J).
 */
export const MobileSaveBar = ({
  unsavedCount,
  onDiscard,
  onSave,
}: {
  unsavedCount: number;
  onDiscard?: () => void;
  onSave?: () => void;
}) => {
  const t = useTranslation();
  if (unsavedCount <= 0) return null;
  return (
    <div className="sticky inset-x-0 bottom-0 shrink-0 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center justify-between gap-3 rounded-xl bg-foreground px-4 py-2.5 text-background">
        <span className="flex items-center gap-2 text-xs">
          <span
            className="size-2 rounded-full bg-status-yellow"
            aria-hidden="true"
          />
          {t("templates.editor.mobile.unsavedChanges", {
            count: unsavedCount,
          })}
        </span>
        <span className="flex items-center gap-1">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-8 text-background hover:bg-white/10 hover:text-background"
            onClick={onDiscard}
          >
            {t("templates.editor.mobile.discard")}
          </Button>
          <Button type="button" size="sm" className="h-8" onClick={onSave}>
            {t("templates.editor.mobile.save")}
          </Button>
        </span>
      </div>
    </div>
  );
};
