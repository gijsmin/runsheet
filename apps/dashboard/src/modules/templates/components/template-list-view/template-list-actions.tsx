import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { DownloadIcon, PlusIcon } from "lucide-react";
import type { TemplateType } from "../types";
import { TemplateCreateMenu } from "./template-create-menu";

/**
 * Top-right header actions. Desktop: a disabled Import placeholder plus the New
 * template dropdown (hidden in the true-empty state, where the cards create).
 * Mobile: a single plus button that opens the create sheet.
 */
export const TemplateListActions = ({
  canManage,
  isMobile,
  isEmpty,
  onCreate,
  onOpenCreateSheet,
}: {
  canManage: boolean;
  isMobile: boolean;
  isEmpty: boolean;
  onCreate: (type: TemplateType) => void;
  onOpenCreateSheet: () => void;
}) => {
  const t = useTranslation();

  if (isMobile) {
    return canManage ? (
      <Button
        type="button"
        size="icon-sm"
        aria-label={t("templates.actions.newTemplate")}
        onClick={onOpenCreateSheet}
      >
        <PlusIcon aria-hidden="true" />
      </Button>
    ) : null;
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled
        title={t("templates.actions.importUnavailable")}
      >
        <DownloadIcon aria-hidden="true" />
        {t("templates.actions.import")}
      </Button>
      {canManage && !isEmpty ? (
        <TemplateCreateMenu onCreate={onCreate} />
      ) : null}
    </div>
  );
};
