import { useTranslation } from "@runsheet/i18n";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import {
  Avatar,
  AvatarFallback,
  getAvatarInitials,
} from "@runsheet/ui/components/ui/avatar";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { seedToColors } from "@runsheet/ui/lib/seed";
import { cn } from "@runsheet/ui/lib/utils";
import { ExternalLinkIcon } from "lucide-react";
import {
  partnerStatusTone,
  partnerTypeDotClass,
  partnerTypeLabelKey,
} from "@/modules/partners/lib/partner-badges";
import type { PartnerListRow } from "@/modules/partners/lib/partner-row-model";

export const PartnerIdentityCell = ({ row }: { row: PartnerListRow }) => (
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
);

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

export const PrimaryContactCell = ({ row }: { row: PartnerListRow }) => {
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

export const WebsiteCell = ({ row }: { row: PartnerListRow }) => {
  if (!row.website || !row.websiteHost) {
    return <span className="text-text-3 text-xs">-</span>;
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

const normalizeHref = (website: string): string =>
  /^https?:\/\//i.test(website) ? website : `https://${website}`;
