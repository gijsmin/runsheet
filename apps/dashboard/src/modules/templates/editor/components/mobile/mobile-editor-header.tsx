import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { ChevronLeftIcon, MoreHorizontalIcon } from "lucide-react";

/**
 * Mobile editor header — back, title, "{type} · {saved/unsaved}", and a "…" more
 * menu. Presentational chrome: the real back/more/save wiring is owned by
 * `TemplateEditorForm` and lands when it flips to `BlockEditor` (Phase J).
 */
export const MobileEditorHeader = ({
  title,
  typeLabel,
  unsaved,
  onBack,
  onMore,
}: {
  title: string;
  typeLabel: string;
  unsaved: boolean;
  onBack?: (() => void) | undefined;
  onMore?: (() => void) | undefined;
}) => {
  const t = useTranslation();
  return (
    <header className="flex shrink-0 items-center gap-2 border-border-1 border-b bg-surface px-2 py-2.5">
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        aria-label={t("templates.editor.mobile.back")}
        onClick={onBack}
      >
        <ChevronLeftIcon className="size-5" aria-hidden="true" />
      </Button>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-sm text-text-1">{title}</p>
        <p className="truncate text-text-3 text-xs">
          {typeLabel}
          {" · "}
          <span className={unsaved ? "text-status-yellow-fg" : "text-text-3"}>
            {unsaved
              ? t("templates.editor.mobile.unsaved")
              : t("templates.editor.mobile.saved")}
          </span>
        </p>
      </div>
      {onMore ? (
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label={t("templates.editor.block.moreActions")}
          onClick={onMore}
        >
          <MoreHorizontalIcon className="size-5" aria-hidden="true" />
        </Button>
      ) : null}
    </header>
  );
};
