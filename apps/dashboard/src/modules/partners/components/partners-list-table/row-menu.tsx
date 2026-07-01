import { useTranslation } from "@runsheet/i18n";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { ArchiveIcon, EyeIcon, PencilIcon, RotateCcwIcon } from "lucide-react";
import { OverflowMenuTrigger } from "@/components/menus/overflow-menu-trigger";
import type { PartnerListRow } from "@/modules/partners/lib/partner-row-model";

export type PartnerRowActions = {
  canEdit: boolean;
  canArchive: boolean;
  canRestore: boolean;
  onViewDetails: (row: PartnerListRow) => void;
  onEdit: (row: PartnerListRow) => void;
  onArchive: (row: PartnerListRow) => void;
  onRestore: (row: PartnerListRow) => void;
};

export const PartnerRowMenu = ({
  row,
  actions,
}: {
  row: PartnerListRow;
  actions: PartnerRowActions;
}) => {
  const t = useTranslation();
  const isActive = row.status === "ACTIVE";
  return (
    <DropdownMenu>
      <OverflowMenuTrigger
        componentName="PartnerRowMenu"
        ariaLabel={t("partners.table.actionsAria", { name: row.name })}
        onClick={(event) => event.stopPropagation()}
      />
      <DropdownMenuContent
        align="end"
        className="w-44"
        onClick={(event) => event.stopPropagation()}
      >
        <DropdownMenuItem onClick={() => actions.onViewDetails(row)}>
          <EyeIcon aria-hidden="true" />
          {t("partners.actions.viewDetails")}
        </DropdownMenuItem>
        {isActive ? (
          <>
            <DropdownMenuItem
              disabled={!actions.canEdit}
              onClick={() => actions.onEdit(row)}
            >
              <PencilIcon aria-hidden="true" />
              {t("partners.actions.edit")}
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              disabled={!actions.canArchive}
              onClick={() => actions.onArchive(row)}
            >
              <ArchiveIcon aria-hidden="true" />
              {t("partners.actions.archive")}
            </DropdownMenuItem>
          </>
        ) : (
          <DropdownMenuItem
            disabled={!actions.canRestore}
            onClick={() => actions.onRestore(row)}
          >
            <RotateCcwIcon aria-hidden="true" />
            {t("partners.actions.restore")}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
