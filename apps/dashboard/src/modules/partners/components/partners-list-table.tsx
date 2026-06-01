import { useTranslation } from "@runsheet/i18n";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import {
  Avatar,
  AvatarFallback,
  getAvatarInitials,
} from "@runsheet/ui/components/ui/avatar";
import { Badge } from "@runsheet/ui/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import type { DataTableColumnDef } from "@runsheet/ui/data-table";
import { seedToColors } from "@runsheet/ui/lib/seed";
import { cn } from "@runsheet/ui/lib/utils";
import {
  ArchiveIcon,
  ExternalLinkIcon,
  EyeIcon,
  MoreHorizontalIcon,
  PencilIcon,
  RotateCcwIcon,
} from "lucide-react";
import { useMemo } from "react";
import { coerceAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
import { describeLastUpdated } from "@/modules/partners/lib/format-last-updated";
import {
  partnerStatusTone,
  partnerTypeDotClass,
  partnerTypeLabelKey,
} from "@/modules/partners/lib/partner-badges";
import type { PartnerListRow } from "@/modules/partners/lib/partner-row-model";

type Translate = ReturnType<typeof useTranslation>;

export type PartnerRowActions = {
  canEdit: boolean;
  canArchive: boolean;
  canRestore: boolean;
  onViewDetails: (row: PartnerListRow) => void;
  onEdit: (row: PartnerListRow) => void;
  onArchive: (row: PartnerListRow) => void;
  onRestore: (row: PartnerListRow) => void;
};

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
        cell: ({ row }) => (
          <div className="flex min-w-0 items-center gap-3">
            <Avatar role="img" aria-label={row.name}>
              <AvatarFallback style={seedToColors(row.id)}>
                {getAvatarInitials(row.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="truncate font-medium text-xs leading-[1.3]">
                {row.name}
              </div>
              {row.emailDomain ? (
                <div className="truncate text-text-3 text-xxs leading-[1.3]">
                  {row.emailDomain}
                </div>
              ) : null}
            </div>
          </div>
        ),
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

export const PartnerTypeBadge = ({
  type,
}: {
  type: PartnerListRow["type"];
}) => {
  const t = useTranslation();
  return (
    <Badge
      variant="outline"
      className="h-6 gap-1.5 rounded-md border-border-1 bg-surface px-2.5 text-foreground text-xxs font-medium shadow-xs"
    >
      <span
        className={cn("size-1.5 rounded-full", partnerTypeDotClass(type))}
        aria-hidden="true"
      />
      {t(partnerTypeLabelKey(type))}
    </Badge>
  );
};

export const PartnerStatusBadge = ({
  status,
}: {
  status: PartnerListRow["status"];
}) => {
  const t = useTranslation();
  return (
    <StatusBadge
      label={
        status === "ACTIVE"
          ? t("partners.table.statusActive")
          : t("partners.table.statusArchived")
      }
      tone={partnerStatusTone(status)}
      variant="outline"
      className="h-6 px-2.5 text-or shadow-xs"
    />
  );
};

const PrimaryContactCell = ({ row }: { row: PartnerListRow }) => {
  const t = useTranslation();
  if (!row.primaryContact) {
    return (
      <span className="truncate text-text-3 text-xs">
        {t("partners.table.noPrimaryContact")}
      </span>
    );
  }
  return (
    <div className="min-w-0">
      <div className="truncate font-medium text-foreground text-xs leading-[1.3]">
        {row.primaryContact.name}
      </div>
      {row.primaryContact.role ? (
        <div className="truncate text-text-3 text-xxs leading-[1.3]">
          {row.primaryContact.role}
        </div>
      ) : null}
    </div>
  );
};

const WebsiteCell = ({ row }: { row: PartnerListRow }) => {
  if (!row.website || !row.websiteHost) {
    return <span className="text-text-3 text-xs">—</span>;
  }
  return (
    <a
      href={normalizeHref(row.website)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-w-0 items-center gap-1.5 text-text-2 text-xs hover:text-foreground hover:underline"
      // The row is a Link; stop the click from also navigating to the drawer.
      onClick={(event) => event.stopPropagation()}
    >
      <ExternalLinkIcon
        className="size-3 shrink-0 text-text-3"
        aria-hidden="true"
      />
      <span className="truncate">{row.websiteHost}</span>
    </a>
  );
};

const PartnerRowMenu = ({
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
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            data-component="PartnerRowMenu"
            className="grid size-7 shrink-0 place-items-center rounded text-text-3 hover:bg-muted hover:text-foreground"
            aria-label={t("partners.table.actionsAria", { name: row.name })}
            onClick={(event) => event.stopPropagation()}
          />
        }
      >
        <MoreHorizontalIcon className="size-3.5" aria-hidden="true" />
      </DropdownMenuTrigger>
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

export const PartnerMobileRow = ({ row }: { row: PartnerListRow }) => {
  const t = useTranslation();
  return (
    <div className="flex min-w-0 items-start gap-3">
      <Avatar role="img" aria-label={row.name}>
        <AvatarFallback style={seedToColors(row.id)}>
          {getAvatarInitials(row.name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          <div className="truncate font-medium">{row.name}</div>
          <PartnerStatusBadge status={row.status} />
        </div>
        {row.emailDomain ? (
          <div className="truncate text-text-3 text-xs">{row.emailDomain}</div>
        ) : null}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <PartnerTypeBadge type={row.type} />
          <span className="text-text-3 text-xs">
            {row.primaryContact
              ? row.primaryContact.name
              : t("partners.table.noPrimaryContact")}
          </span>
        </div>
      </div>
    </div>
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

const normalizeHref = (website: string): string =>
  /^https?:\/\//i.test(website) ? website : `https://${website}`;
