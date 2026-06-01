import { useTranslation } from "@runsheet/i18n";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { Button } from "@runsheet/ui/components/ui/button";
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
  PlusIcon,
  RotateCcwIcon,
  StarIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DrawerSection } from "@/components/drawer/drawer-section";
import { useArchivePartnerContact } from "@/modules/partners/api/use-archive-partner-contact";
import type { PartnerDetailRecord } from "@/modules/partners/api/use-partner-detail";
import { useRestorePartnerContact } from "@/modules/partners/api/use-restore-partner-contact";
import { useSetPrimaryPartnerContact } from "@/modules/partners/api/use-set-primary-partner-contact";
import { getPartnerContactInitials } from "@/modules/partners/lib/partner-drawer-display";
import { formatContactName } from "@/modules/partners/lib/partner-row-model";
import type { PartnerContactRecord } from "./partner-drawer-types";

export const PartnerContactsTab = ({
  partner,
  canCreate,
  canUpdate,
  canArchive,
  canRestore,
  onAdd,
  onEdit,
  onChanged,
}: {
  partner: PartnerDetailRecord;
  canCreate: boolean;
  canUpdate: boolean;
  canArchive: boolean;
  canRestore: boolean;
  onAdd: () => void;
  onEdit: (contactId: string) => void;
  onChanged: () => void;
}) => {
  const t = useTranslation();
  const active = partner.contacts.filter(
    (contact) => contact.status === "ACTIVE",
  );
  const archived = partner.contacts.filter(
    (contact) => contact.status === "ARCHIVED",
  );
  return (
    <div className="pb-6">
      <DrawerSection
        title={`${t("partners.drawer.contacts")} · ${t("partners.drawer.contactCount", { count: active.length })}`}
        action={
          canCreate ? (
            <Button type="button" size="xs" variant="ghost" onClick={onAdd}>
              <PlusIcon data-icon="inline-start" aria-hidden="true" />
              {t("partners.actions.addContact")}
            </Button>
          ) : null
        }
      >
        <div className="grid gap-2">
          {active.map((contact) => (
            <ContactCard
              key={contact.id}
              contact={contact}
              canUpdate={canUpdate}
              canArchive={canArchive}
              canRestore={canRestore}
              onEdit={() => onEdit(contact.id)}
              onChanged={onChanged}
            />
          ))}
        </div>
      </DrawerSection>
      {archived.length > 0 ? (
        <DrawerSection title={t("partners.drawer.archivedContactTitle")}>
          <div className="grid gap-2">
            {archived.map((contact) => (
              <ContactCard
                key={contact.id}
                contact={contact}
                canUpdate={false}
                canArchive={false}
                canRestore={canRestore}
                onEdit={() => onEdit(contact.id)}
                onChanged={onChanged}
              />
            ))}
          </div>
        </DrawerSection>
      ) : null}
      <p className="px-5 pt-4 text-xs leading-5 text-text-3">
        {t("partners.drawer.archiveContactDescription")}
      </p>
    </div>
  );
};

const ContactCard = ({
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
          <div className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-soft-fg text-xs font-semibold">
            {getPartnerContactInitials(formatContactName(contact))}
          </div>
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
                <Badge variant="outline">
                  {t("partners.table.statusArchived")}
                </Badge>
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
                    onClick={() =>
                      runAction(
                        () => setPrimaryPartnerContact(contact.id),
                        t("partners.toast.primaryUpdated"),
                      )
                    }
                  >
                    <StarIcon aria-hidden="true" />
                    {t("partners.actions.setPrimary")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={!canArchive || confirming}
                    onClick={() => setConfirmingAction("archive")}
                  >
                    <ArchiveIcon aria-hidden="true" />
                    {t("partners.actions.archiveContact")}
                  </DropdownMenuItem>
                </>
              ) : (
                <DropdownMenuItem
                  disabled={!canRestore || confirming}
                  onClick={() => setConfirmingAction("restore")}
                >
                  <RotateCcwIcon aria-hidden="true" />
                  {t("partners.actions.restoreContact")}
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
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
