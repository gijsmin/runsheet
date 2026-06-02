import { useTranslation } from "@runsheet/i18n";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import { Badge } from "@runsheet/ui/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { cn } from "@runsheet/ui/lib/utils";
import {
  ArchiveIcon,
  MailIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PhoneIcon,
  RotateCcwIcon,
  StarIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useArchivePartnerContact } from "@/modules/partners/api/use-archive-partner-contact";
import { useRestorePartnerContact } from "@/modules/partners/api/use-restore-partner-contact";
import { useSetPrimaryPartnerContact } from "@/modules/partners/api/use-set-primary-partner-contact";
import type { PartnerContactRecord } from "@/modules/partners/components/partner-drawer-types";
import { getPartnerContactInitials } from "@/modules/partners/lib/partner-drawer-display";
import { formatContactName } from "@/modules/partners/lib/partner-row-model";

export const PartnerContactCard = ({
  contact,
  canUpdate,
  canArchive,
  canRestore,
  onEdit,
  onChanged,
}: {
  contact: PartnerContactRecord;
  canUpdate: boolean;
  canArchive: boolean;
  canRestore: boolean;
  onEdit: () => void;
  onChanged: () => void;
}) => {
  const t = useTranslation();
  const { archivePartnerContact, fetching: archiveFetching } =
    useArchivePartnerContact();
  const { restorePartnerContact, fetching: restoreFetching } =
    useRestorePartnerContact();
  const { setPrimaryPartnerContact } = useSetPrimaryPartnerContact();
  const archived = contact.status === "ARCHIVED";
  const [confirmingAction, setConfirmingAction] = useState<
    "archive" | "restore" | null
  >(null);
  const confirming = archiveFetching || restoreFetching;

  const runAction = (action: () => Promise<unknown>, message: string) => {
    void action()
      .then(() => {
        toast.success(message);
        onChanged();
      })
      .catch(() => toast.error(t("partners.errors.unknown")));
  };
  const runConfirmedAction = async () => {
    if (!confirmingAction || confirming) return;
    try {
      if (confirmingAction === "archive") {
        await archivePartnerContact(contact.id);
        toast.success(t("partners.toast.contactArchived"));
      } else {
        await restorePartnerContact(contact.id);
        toast.success(t("partners.toast.contactRestored"));
      }
      setConfirmingAction(null);
      onChanged();
    } catch {
      toast.error(t("partners.errors.unknown"));
    }
  };

  return (
    <>
      <div
        className={cn(
          "rounded-lg border border-border-1 bg-surface px-3.5 py-3",
          contact.isPrimary && !archived && "border-brand/30 bg-brand-soft/20",
          archived && "opacity-60",
        )}
      >
        <div className="flex items-start gap-3">
          <ContactAvatar contact={contact} />
          <ContactDetails contact={contact} archived={archived} />
          <ContactActions
            archived={archived}
            canArchive={canArchive}
            canRestore={canRestore}
            canUpdate={canUpdate}
            confirming={confirming}
            contact={contact}
            onArchive={() => setConfirmingAction("archive")}
            onEdit={onEdit}
            onRestore={() => setConfirmingAction("restore")}
            onSetPrimary={() =>
              runAction(
                () => setPrimaryPartnerContact(contact.id),
                t("partners.toast.primaryUpdated"),
              )
            }
          />
        </div>
      </div>
      <ConfirmDialog
        open={confirmingAction !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmingAction(null);
        }}
        title={t(
          confirmingAction === "restore"
            ? "partners.drawer.restoreContactTitle"
            : "partners.drawer.archiveContactTitle",
        )}
        description={t(
          confirmingAction === "restore"
            ? "partners.drawer.restoreContactBody"
            : "partners.drawer.archiveContactBody",
          { name: formatContactName(contact) },
        )}
        cancelLabel={t("partners.actions.cancel")}
        confirmLabel={t(
          confirmingAction === "restore"
            ? "partners.drawer.restoreContactConfirm"
            : "partners.drawer.archiveContactConfirm",
        )}
        confirming={confirming}
        confirmingLabel={t("partners.drawer.confirming")}
        tone={confirmingAction === "restore" ? "default" : "destructive"}
        onConfirm={() => void runConfirmedAction()}
      />
    </>
  );
};

const ContactAvatar = ({ contact }: { contact: PartnerContactRecord }) => (
  <div className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-soft-fg text-xs font-semibold">
    {getPartnerContactInitials(formatContactName(contact))}
  </div>
);

const ContactDetails = ({
  archived,
  contact,
}: {
  archived: boolean;
  contact: PartnerContactRecord;
}) => {
  const t = useTranslation();
  return (
    <div className="min-w-0 flex-1">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span className="truncate font-semibold text-sm">
          {formatContactName(contact)}
        </span>
        {contact.isPrimary && !archived ? (
          <Badge
            variant="outline"
            className="gap-1 rounded-full border-brand/30 bg-brand-soft text-brand-soft-fg"
          >
            <StarIcon className="size-3" aria-hidden="true" />
            {t("partners.drawer.primary")}
          </Badge>
        ) : null}
        {archived ? (
          <Badge variant="outline">{t("partners.table.statusArchived")}</Badge>
        ) : null}
      </div>
      {contact.role ? (
        <div className="mt-0.5 text-xs text-text-3">{contact.role}</div>
      ) : null}
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-text-3">
        {contact.email ? (
          <span className="inline-flex items-center gap-1">
            <MailIcon className="size-3" aria-hidden="true" />
            {contact.email}
          </span>
        ) : null}
        {contact.phone ? (
          <span className="inline-flex items-center gap-1">
            <PhoneIcon className="size-3" aria-hidden="true" />
            {contact.phone}
          </span>
        ) : null}
      </div>
    </div>
  );
};

const ContactActions = ({
  archived,
  canArchive,
  canRestore,
  canUpdate,
  confirming,
  contact,
  onArchive,
  onEdit,
  onRestore,
  onSetPrimary,
}: {
  archived: boolean;
  canArchive: boolean;
  canRestore: boolean;
  canUpdate: boolean;
  confirming: boolean;
  contact: PartnerContactRecord;
  onArchive: () => void;
  onEdit: () => void;
  onRestore: () => void;
  onSetPrimary: () => void;
}) => {
  const t = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className="grid size-7 place-items-center rounded text-text-3 hover:bg-muted hover:text-foreground"
            aria-label={t("partners.table.actions")}
          />
        }
      >
        <MoreHorizontalIcon className="size-3.5" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        {!archived ? (
          <>
            <DropdownMenuItem disabled={!canUpdate} onClick={onEdit}>
              <PencilIcon aria-hidden="true" />
              {t("partners.actions.editContact")}
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!canUpdate || contact.isPrimary}
              onClick={onSetPrimary}
            >
              <StarIcon aria-hidden="true" />
              {t("partners.actions.setPrimary")}
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              disabled={!canArchive || confirming}
              onClick={onArchive}
            >
              <ArchiveIcon aria-hidden="true" />
              {t("partners.actions.archiveContact")}
            </DropdownMenuItem>
          </>
        ) : (
          <DropdownMenuItem
            disabled={!canRestore || confirming}
            onClick={onRestore}
          >
            <RotateCcwIcon aria-hidden="true" />
            {t("partners.actions.restoreContact")}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
