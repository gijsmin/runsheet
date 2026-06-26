import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { DownloadIcon, ListChecksIcon, PlusIcon } from "lucide-react";
import type { TemplateType } from "../types";
import { TemplateCreateMenu } from "./template-create-menu";

/**
 * Top-right header actions. Desktop: an Assignments link — shown only with
 * `event.templates.manage`, since the assignments page's query and mutations both
 * require it — a disabled Import placeholder, plus the New template dropdown
 * (hidden in the true-empty state, where the cards create). Mobile: a single plus
 * button that opens the create sheet.
 */
export const TemplateListActions = ({
  canManage,
  canOpenAssignments,
  isMobile,
  isEmpty,
  onCreate,
  onOpenCreateSheet,
  onOpenAssignments,
}: {
  canManage: boolean;
  canOpenAssignments: boolean;
  isMobile: boolean;
  isEmpty: boolean;
  onCreate: (type: TemplateType) => void;
  onOpenCreateSheet: () => void;
  onOpenAssignments: () => void;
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
      {canOpenAssignments ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onOpenAssignments}
        >
          <ListChecksIcon aria-hidden="true" />
          {t("templates.assignments.open")}
        </Button>
      ) : null}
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
