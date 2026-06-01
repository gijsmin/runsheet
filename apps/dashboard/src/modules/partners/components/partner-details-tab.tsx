import { useTranslation } from "@runsheet/i18n";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  ArchiveIcon,
  ExternalLinkIcon,
  PencilIcon,
  RotateCcwIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  DangerZone,
  DrawerSection,
  PropertyRows,
} from "@/components/drawer/drawer-section";
import { formatAbsoluteDate } from "@/lib/format-date";
import { useArchivePartner } from "@/modules/partners/api/use-archive-partner";
import type { PartnerDetailRecord } from "@/modules/partners/api/use-partner-detail";
import { useRestorePartner } from "@/modules/partners/api/use-restore-partner";
import { PartnerTypeBadge } from "@/modules/partners/components/partners-list-table";
import {
  formatPartnerLastUpdated,
  formatPartnerWebsiteDisplay,
} from "@/modules/partners/lib/partner-drawer-display";

export const PartnerDetailsTab = ({
  partner,
  canEdit,
  canArchive,
  canRestore,
  onEdit,
  onChanged,
}: {
  partner: PartnerDetailRecord;
  canEdit: boolean;
  canArchive: boolean;
  canRestore: boolean;
  onEdit: () => void;
  onChanged: () => void;
}) => {
  const t = useTranslation();
  return (
    <div className="pb-6">
      <DrawerSection
        title={t("partners.drawer.detailsTitle")}
        action={
          canEdit ? (
            <Button type="button" variant="ghost" size="xs" onClick={onEdit}>
              <PencilIcon data-icon="inline-start" aria-hidden="true" />
              {t("partners.actions.edit")}
            </Button>
          ) : null
        }
      >
        <PropertyRows
          rows={[
            { label: t("partners.fields.partnerName"), value: partner.name },
            {
              label: t("partners.fields.type"),
              value: <PartnerTypeBadge type={partner.type} />,
            },
            {
              label: t("partners.fields.website"),
              value: partner.website ? (
                <a
                  className="inline-flex items-center gap-1 text-brand hover:underline"
                  href={partner.website}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLinkIcon className="size-3" aria-hidden="true" />
                  {formatPartnerWebsiteDisplay(partner.website)}
                </a>
              ) : (
                t("partners.drawer.emptyValue")
              ),
            },
            {
              label: t("partners.fields.emailDomain"),
              value: partner.emailDomain ?? t("partners.drawer.emptyValue"),
            },
            {
              label: t("partners.fields.phone"),
              value: partner.phone ?? t("partners.drawer.emptyValue"),
            },
          ]}
        />
      </DrawerSection>
      <DrawerSection title={t("partners.drawer.notesTitle")}>
        <p className="text-sm leading-6 text-text-2">
          {partner.notes ?? t("partners.drawer.emptyValue")}
        </p>
      </DrawerSection>
      <DrawerSection
        title={t("partners.drawer.lifecycleTitle")}
        className="border-border-1 border-t"
      >
        <PropertyRows
          rows={[
            {
              label: t("partners.drawer.created"),
              value: formatAbsoluteDate(partner.createdAt),
            },
            {
              label: t("partners.drawer.lastUpdated"),
              value: formatPartnerLastUpdated(partner.updatedAt, t),
            },
          ]}
        />
      </DrawerSection>
      <PartnerDangerZone
        partner={partner}
        canArchive={canArchive}
        canRestore={canRestore}
        onChanged={onChanged}
      />
    </div>
  );
};

const PartnerDangerZone = ({
  partner,
  canArchive,
  canRestore,
  onChanged,
}: {
  partner: PartnerDetailRecord;
  canArchive: boolean;
  canRestore: boolean;
  onChanged: () => void;
}) => {
  const t = useTranslation();
  const { archivePartner, fetching: archiveFetching } = useArchivePartner();
  const { restorePartner, fetching: restoreFetching } = useRestorePartner();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const confirming = archiveFetching || restoreFetching;
  const isArchiving = partner.status === "ACTIVE";
  const runAction = async () => {
    if (confirming) return;
    const action = isArchiving
      ? archivePartner(partner.id)
      : restorePartner(partner.id);
    try {
      await action;
      setConfirmOpen(false);
      toast.success(
        t(isArchiving ? "partners.toast.archived" : "partners.toast.restored"),
      );
      onChanged();
    } catch {
      toast.error(t("partners.errors.unknown"));
    }
  };
  return (
    <>
      <DangerZone
        description={
          isArchiving
            ? t("partners.drawer.archivePartnerDescription")
            : t("partners.drawer.restorePartnerBody")
        }
        button={
          isArchiving ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1 border-destructive/20 bg-destructive/5 text-destructive hover:bg-destructive/10"
              disabled={!canArchive || confirming}
              onClick={() => setConfirmOpen(true)}
            >
              <ArchiveIcon className="size-3.5" aria-hidden="true" />
              {t("partners.drawer.archivePartner")}
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1"
              disabled={!canRestore || confirming}
              onClick={() => setConfirmOpen(true)}
            >
              <RotateCcwIcon className="size-3.5" aria-hidden="true" />
              {t("partners.drawer.restorePartner")}
            </Button>
          )
        }
      />
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={t(
          isArchiving
            ? "partners.drawer.archivePartnerTitle"
            : "partners.drawer.restorePartnerTitle",
        )}
        description={t(
          isArchiving
            ? "partners.drawer.archivePartnerBody"
            : "partners.drawer.restorePartnerBody",
        )}
        cancelLabel={t("partners.actions.cancel")}
        confirmLabel={t(
          isArchiving
            ? "partners.drawer.archivePartnerConfirm"
            : "partners.drawer.restorePartnerConfirm",
        )}
        confirming={confirming}
        confirmingLabel={t("partners.drawer.confirming")}
        tone={isArchiving ? "destructive" : "default"}
        onConfirm={() => void runAction()}
      />
    </>
  );
};
