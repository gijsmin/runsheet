import { useTranslation } from "@runsheet/i18n";
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "@runsheet/ui/components/ui/sheet";
import { ArchiveIcon, EyeIcon, RotateCcwIcon, SendIcon } from "lucide-react";
import type { TemplateEditorActionTemplate } from "./template-editor-actions";

type TemplateEditorMobileMoreSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canPreview: boolean;
  canManage: boolean;
  canSend: boolean;
  template: TemplateEditorActionTemplate;
  onPreview: () => void;
  onSend: () => void;
  onArchive: (templateId: string) => void;
  onRestore: (templateId: string) => void;
};

/** Mobile bottom sheet for preview/send/archive editor actions. */
export const TemplateEditorMobileMoreSheet = ({
  open,
  onOpenChange,
  canPreview,
  canManage,
  canSend,
  template,
  onPreview,
  onSend,
  onArchive,
  onRestore,
}: TemplateEditorMobileMoreSheetProps) => {
  const t = useTranslation();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="gap-0 rounded-t-2xl p-0"
      >
        <div
          className="mx-auto mt-2.5 h-1.5 w-9 rounded-full bg-muted-foreground/30"
          aria-hidden="true"
        />
        <SheetTitle className="sr-only">
          {t("templates.actions.more")}
        </SheetTitle>
        <div className="flex flex-col py-1 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {canPreview ? (
            <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onPreview();
              }}
              className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-muted"
            >
              <EyeIcon className="size-4 text-text-3" aria-hidden="true" />
              {t("templates.actions.previewAs")}
            </button>
          ) : null}
          {canSend && canManage ? (
            <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onSend();
              }}
              className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-muted"
            >
              <SendIcon className="size-4 text-text-3" aria-hidden="true" />
              {t("templates.send.title")}
            </button>
          ) : null}
          {template && canManage ? (
            template.status === "ARCHIVED" ? (
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  onRestore(template.id);
                }}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-muted"
              >
                <RotateCcwIcon
                  className="size-4 text-text-3"
                  aria-hidden="true"
                />
                {t("templates.actions.restore")}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  onArchive(template.id);
                }}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-destructive text-sm hover:bg-muted"
              >
                <ArchiveIcon className="size-4" aria-hidden="true" />
                {t("templates.actions.archive")}
              </button>
            )
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
};
