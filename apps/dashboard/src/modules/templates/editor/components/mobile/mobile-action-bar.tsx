import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { EyeIcon, PencilIcon, PlusIcon } from "lucide-react";

/**
 * Mobile action bar — Edit · Preview · Add section. Edit/Preview drive the
 * editor's read-only preview mode (the active one is filled); Add inserts a
 * section directly. The prominent indigo Add is the primary action.
 */
export const MobileActionBar = ({
  addLabel,
  mode,
  onModeChange,
  onAdd,
  canAdd = true,
}: {
  addLabel: string;
  mode: "edit" | "preview";
  onModeChange: (mode: "edit" | "preview") => void;
  onAdd?: (() => void) | undefined;
  canAdd?: boolean;
}) => {
  const t = useTranslation();
  return (
    <div className="flex shrink-0 items-center gap-2 border-border-1 border-b bg-canvas px-3 py-2">
      <Button
        type="button"
        size="sm"
        variant={mode === "edit" ? "secondary" : "outline"}
        aria-pressed={mode === "edit"}
        onClick={() => onModeChange("edit")}
      >
        <PencilIcon className="size-4" data-icon="inline-start" />
        {t("templates.editor.mobile.edit")}
      </Button>
      <Button
        type="button"
        size="sm"
        variant={mode === "preview" ? "secondary" : "outline"}
        aria-pressed={mode === "preview"}
        onClick={() => onModeChange("preview")}
      >
        <EyeIcon className="size-4" data-icon="inline-start" />
        {t("templates.editor.mobile.preview")}
      </Button>
      {canAdd ? (
        <Button type="button" size="sm" onClick={onAdd} className="ml-auto">
          <PlusIcon className="size-4" data-icon="inline-start" />
          {addLabel}
        </Button>
      ) : null}
    </div>
  );
};
