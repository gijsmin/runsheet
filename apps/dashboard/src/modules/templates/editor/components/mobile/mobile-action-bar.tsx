import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { EyeIcon, PencilIcon, PlusIcon } from "lucide-react";

/**
 * Mobile action bar — Edit · Preview · Add section/block. Presentational chrome;
 * Edit/Preview are owned by `TemplateEditorForm` (wired in Phase J). "Add" drives
 * the editor's add sheet.
 */
export const MobileActionBar = ({
  addLabel,
  onEdit,
  onPreview,
  onAdd,
}: {
  addLabel: string;
  onEdit?: (() => void) | undefined;
  onPreview?: (() => void) | undefined;
  onAdd?: (() => void) | undefined;
}) => {
  const t = useTranslation();
  return (
    <div className="flex shrink-0 items-center gap-2 border-border-1 border-b bg-surface px-3 py-2">
      <Button type="button" size="sm" variant="outline" onClick={onEdit}>
        <PencilIcon className="size-4" data-icon="inline-start" />
        {t("templates.editor.mobile.edit")}
      </Button>
      <Button type="button" size="sm" variant="outline" onClick={onPreview}>
        <EyeIcon className="size-4" data-icon="inline-start" />
        {t("templates.editor.mobile.preview")}
      </Button>
      <Button
        type="button"
        size="sm"
        onClick={onAdd}
        className="ml-auto bg-brand-soft text-brand-soft-fg hover:bg-brand-soft/80"
      >
        <PlusIcon className="size-4" data-icon="inline-start" />
        {addLabel}
      </Button>
    </div>
  );
};
