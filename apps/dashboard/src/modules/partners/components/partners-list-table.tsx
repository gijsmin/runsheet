import { useTranslation } from "@runsheet/i18n";
import type { DataTableColumnDef } from "@runsheet/ui/data-table";
import { useMemo } from "react";

import { coerceAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
import {
  PartnerIdentityCell,
  PartnerStatusBadge,
  PartnerTypeBadge,
  PrimaryContactCell,
  WebsiteCell,
} from "@/modules/partners/components/partners-list-table/cells";

export {
  PartnerMobileRow,
  PartnerStatusBadge,
  PartnerTypeBadge,
} from "@/modules/partners/components/partners-list-table/cells";

import {
  type PartnerRowActions,
  PartnerRowMenu,
} from "@/modules/partners/components/partners-list-table/row-menu";

export type { PartnerRowActions } from "@/modules/partners/components/partners-list-table/row-menu";

import { describeLastUpdated } from "@/modules/partners/lib/format-last-updated";
import type { PartnerListRow } from "@/modules/partners/lib/partner-row-model";

type Translate = ReturnType<typeof useTranslation>;

export const getPartnerRowId = (row: PartnerListRow): string => row.id;

export const usePartnersTableColumns = (
  actions: PartnerRowActions,
): DataTableColumnDef<PartnerListRow>[] => {
  const t = useTranslation();
  return useMemo(
    () => [
      {
        id: "partner",
        header: t("partners.table.partner"),
        width: "minmax(15rem,2fr)",
        skeleton: "media",
        cell: ({ row }) => <PartnerIdentityCell row={row} />,
      },
      {
        id: "type",
        header: t("partners.table.type"),
        width: "minmax(8rem,.7fr)",
        skeleton: "badge",
        cell: ({ row }) => <PartnerTypeBadge type={row.type} />,
      },
      {
        id: "primaryContact",
        header: t("partners.table.primaryContact"),
        width: "minmax(11rem,1fr)",
        skeleton: "stacked",
        cell: ({ row }) => <PrimaryContactCell row={row} />,
      },
      {
        id: "contacts",
        header: t("partners.table.contacts"),
        width: "minmax(5rem,.4fr)",
        align: "left",
        skeleton: "number",
        cell: ({ row }) => (
          <span className="text-text-2 text-xs tabular-nums">
            {row.activeContactCount}
          </span>
        ),
      },
      {
        id: "website",
        header: t("partners.table.website"),
        width: "minmax(8rem,.8fr)",
        skeleton: "text",
        cell: ({ row }) => <WebsiteCell row={row} />,
      },
      {
        id: "status",
        header: t("partners.table.status"),
        width: "minmax(7rem,.55fr)",
        skeleton: "badge",
        cell: ({ row }) => <PartnerStatusBadge status={row.status} />,
      },
      {
        id: "lastUpdated",
        header: t("partners.table.lastUpdated"),
        width: "minmax(6rem,.6fr)",
        skeleton: "text",
        cell: ({ row }) => (
          <span className="truncate text-text-3 text-xs">
            {formatLastUpdated(row.updatedAt, t)}
          </span>
        ),
      },
      {
        id: "actions",
        header: <span className="sr-only">{t("partners.table.actions")}</span>,
        width: "44px",
        align: "right",
        cell: ({ row }) => <PartnerRowMenu row={row} actions={actions} />,
      },
    ],
    [actions, t],
  );
};

export const getErrorDescription = (error: unknown, t: Translate): string => {
  const appError = coerceAppError(error);
  return appError
    ? t(getSafeAppErrorMessageKey(appError))
    : t("partners.list.errorDescription");
};

const formatLastUpdated = (value: string, t: Translate): string => {
  const display = describeLastUpdated(value);
  switch (display.kind) {
    case "now":
      return t("partners.table.lastUpdatedNow");
    case "hours":
      return display.count === 1
        ? t("partners.table.lastUpdatedHoursOne")
        : t("partners.table.lastUpdatedHours", { count: display.count });
    case "yesterday":
      return t("partners.table.lastUpdatedYesterday");
    case "days":
      return t("partners.table.lastUpdatedDays", { count: display.count });
    case "absolute":
      return display.label;
  }
};
