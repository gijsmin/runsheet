import { useTranslation } from "@runsheet/i18n";
import { WorkspacePaneFooter } from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import { SaveIcon } from "lucide-react";
import type { ItemDetailMode } from "@/modules/items/components/types";

type ItemActionBarProps = {
  mode: ItemDetailMode;
  isDirty: boolean;
  isSubmitting: boolean;
  canSave: boolean;
  onCancel: () => void;
};

/** Footer action bar for the item editor: a small cancel and a prominent
 *  submit. Save is a submit button — the parent `<form>` owns the actual
 *  submit handler. Archive/restore lives in the editor's more-actions menu,
 *  not here. */
export const ItemActionBar = ({
  mode,
  isDirty,
  isSubmitting,
  canSave,
  onCancel,
}: ItemActionBarProps) => {
  const t = useTranslation();
  const isCreateMode = mode.kind === "create";
  return (
    <WorkspacePaneFooter data-component="ItemActionBar">
      <Button
        type="button"
        size="sm"
        variant="ghost"
        disabled={isSubmitting || (!isCreateMode && !isDirty)}
        onClick={onCancel}
      >
        {t("items.actions.cancel")}
      </Button>
      <Button type="submit" size="sm" disabled={!canSave} className="flex-1">
        <SaveIcon data-icon="inline-start" aria-hidden="true" />
        {isCreateMode
          ? t("items.actions.create")
          : t("items.actions.saveChanges")}
      </Button>
    </WorkspacePaneFooter>
  );
};
