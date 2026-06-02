import { useTranslation } from "@runsheet/i18n";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import { Button } from "@runsheet/ui/components/ui/button";
import { ArchiveIcon, RotateCcwIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  DangerZone,
  DrawerSection,
  PropertyRows,
} from "@/components/drawer/drawer-section";
import {
  InlineEditableSelect,
  InlineEditableText,
} from "@/components/inline-edit";
import { formatAbsoluteDate } from "@/lib/format-date";
import { useArchivePartner } from "@/modules/partners/api/use-archive-partner";
import type { PartnerDetailRecord } from "@/modules/partners/api/use-partner-detail";
import { useRestorePartner } from "@/modules/partners/api/use-restore-partner";
import type { UpdatePartnerInput } from "@/modules/partners/api/use-update-partner";
import { useUpdatePartner } from "@/modules/partners/api/use-update-partner";
import { partnerTypeLabelKey } from "@/modules/partners/lib/partner-badges";
import {
  formatPartnerLastUpdated,
  formatPartnerWebsiteDisplay,
} from "@/modules/partners/lib/partner-drawer-display";
import {
  validateInlineOptionalText,
  validateInlinePartnerName,
  validateInlineRequiredSelect,
} from "@/modules/partners/lib/partner-inline-edit";
import {
  PARTNER_TYPE_VALUES,
  type PartnerType,
} from "@/modules/partners/lib/partner-types";

export const PartnerDetailsTab = ({
  partner,
  canEdit,
  canArchive,
  canRestore,
  onChanged,
}: {
  partner: PartnerDetailRecord;
  canEdit: boolean;
  canArchive: boolean;
  canRestore: boolean;
  onChanged: () => void;
}) => {
  const t = useTranslation();
  const { updatePartner } = useUpdatePartner();
  // Inline edits are disabled without `partner.update` or while archived
  // (restore first); each field saves on its own, like the attendee detail.
  const readOnly = !canEdit || partner.status === "ARCHIVED";
  const commit = (input: UpdatePartnerInput) =>
    updatePartner(partner.id, input).then(() => onChanged());
  const typeOptions = PARTNER_TYPE_VALUES.map((type) => ({
    value: type,
    label: t(partnerTypeLabelKey(type)),
  }));

  return (
    <div className="pb-6">
      <DrawerSection title={t("partners.drawer.detailsTitle")}>
        <div className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
          <InlineEditableText
            label={t("partners.fields.partnerName")}
            value={partner.name}
            placeholder={t("partners.placeholders.partnerName")}
            required
            readOnly={readOnly}
            validate={validateInlinePartnerName}
            commit={(value) => commit({ name: value })}
          />
          <InlineEditableSelect
            label={t("partners.fields.type")}
            value={partner.type}
            placeholder={t("partners.placeholders.type")}
            required
            readOnly={readOnly}
            options={typeOptions}
            validate={validateInlineRequiredSelect}
            commit={(value) =>
              value ? commit({ type: value as PartnerType }) : Promise.resolve()
            }
          />
          <InlineEditableText
            label={t("partners.fields.website")}
            value={partner.website}
            display={
              partner.website
                ? formatPartnerWebsiteDisplay(partner.website)
                : ""
            }
            placeholder={t("partners.placeholders.website")}
            type="url"
            inputMode="url"
            readOnly={readOnly}
            validate={validateInlineOptionalText}
            commit={(value) => commit({ website: value })}
          />
          <InlineEditableText
            label={t("partners.fields.emailDomain")}
            value={partner.emailDomain}
            placeholder={t("partners.placeholders.emailDomain")}
            readOnly={readOnly}
            validate={validateInlineOptionalText}
            commit={(value) => commit({ emailDomain: value })}
          />
          <InlineEditableText
            label={t("partners.fields.phone")}
            value={partner.phone}
            placeholder={t("partners.placeholders.phone")}
            type="tel"
            inputMode="tel"
            readOnly={readOnly}
            validate={validateInlineOptionalText}
            commit={(value) => commit({ phone: value })}
          />
          <InlineEditableText
            className="sm:col-span-2"
            label={t("partners.drawer.notesTitle")}
            value={partner.notes}
            placeholder={t("partners.placeholders.notes")}
            multiline
            readOnly={readOnly}
            validate={validateInlineOptionalText}
            commit={(value) => commit({ notes: value })}
          />
        </div>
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
