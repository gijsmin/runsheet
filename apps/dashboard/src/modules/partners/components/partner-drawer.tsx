import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { Button } from "@runsheet/ui/components/ui/button";
import { Checkbox } from "@runsheet/ui/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { Input } from "@runsheet/ui/components/ui/input";
import { Label } from "@runsheet/ui/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { cn } from "@runsheet/ui/lib/utils";
import {
  ArchiveIcon,
  ExternalLinkIcon,
  MailIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PhoneIcon,
  PlusIcon,
  RotateCcwIcon,
  StarIcon,
  XIcon,
} from "lucide-react";
import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from "react";
import { toast } from "sonner";
import {
  DangerZone,
  DrawerSection,
  PropertyRows,
} from "@/components/drawer/drawer-section";
import { DrawerTabLink } from "@/components/drawer/drawer-tab-link";
import { MemberDrawerHeader } from "@/components/drawer/member-drawer-header";
import { formatAbsoluteDate } from "@/lib/format-date";
import {
  canArchivePartnerContacts,
  canArchivePartners,
  canCreatePartnerContacts,
  canRestorePartnerContacts,
  canRestorePartners,
  canUpdatePartnerContacts,
  canUpdatePartners,
  canViewPartnerActivity,
  canViewPartnerContacts,
} from "@/lib/permissions";
import { useArchivePartner } from "@/modules/partners/api/use-archive-partner";
import { useArchivePartnerContact } from "@/modules/partners/api/use-archive-partner-contact";
import { useCreatePartner } from "@/modules/partners/api/use-create-partner";
import { useCreatePartnerContact } from "@/modules/partners/api/use-create-partner-contact";
import {
  type PartnerActivityNode,
  usePartnerActivity,
} from "@/modules/partners/api/use-partner-activity";
import type {
  PartnerDetailRecord,
  usePartnerDetail,
} from "@/modules/partners/api/use-partner-detail";
import { useRestorePartner } from "@/modules/partners/api/use-restore-partner";
import { useRestorePartnerContact } from "@/modules/partners/api/use-restore-partner-contact";
import { useSetPrimaryPartnerContact } from "@/modules/partners/api/use-set-primary-partner-contact";
import { useUpdatePartner } from "@/modules/partners/api/use-update-partner";
import { useUpdatePartnerContact } from "@/modules/partners/api/use-update-partner-contact";
import {
  PartnerStatusBadge,
  PartnerTypeBadge,
} from "@/modules/partners/components/partners-list-table";
import { describeLastUpdated } from "@/modules/partners/lib/format-last-updated";
import type { PartnersDrawerRoute } from "@/modules/partners/lib/parse-partner-route";
import { partnerTypeLabelKey } from "@/modules/partners/lib/partner-badges";
import {
  contactDraftFromRecord,
  contactDraftToMutationInput,
  emptyContactDraft,
  emptyPartnerDraft,
  type PartnerContactDraft,
  type PartnerDraft,
  partnerDraftFromRecord,
  partnerDraftToMutationInput,
} from "@/modules/partners/lib/partner-form";
import {
  formatContactName,
  getPrimaryContactSummary,
} from "@/modules/partners/lib/partner-row-model";
import { PARTNER_TYPE_VALUES } from "@/modules/partners/lib/partner-types";
import type { ActorOption } from "@/modules/workspaces/activity/components/activity-row";
import { ActivityTimeline } from "@/modules/workspaces/activity/components/activity-timeline";
import {
  type ActivityFormatContext,
  groupActivityByPeriod,
} from "@/modules/workspaces/activity/lib/activity-feed";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";

type PartnerContactRecord = PartnerDetailRecord["contacts"][number];

type PartnerDrawerCallbacks = {
  onClose: () => void;
  onOpenTab: (
    partnerId: string,
    tab: "details" | "contacts" | "activity",
  ) => void;
  onOpenEdit: (partnerId: string) => void;
  onOpenCreateContact: (partnerId: string) => void;
  onOpenEditContact: (partnerId: string, contactId: string) => void;
  onCreated: (partnerId: string) => void;
  onChanged: () => void;
};

export const PartnerDrawerFrame = ({
  workspace,
  drawerRoute,
  partnerQuery,
  callbacks,
}: {
  workspace: ActiveWorkspace;
  drawerRoute: PartnersDrawerRoute;
  partnerQuery: ReturnType<typeof usePartnerDetail>;
  callbacks: PartnerDrawerCallbacks;
}) => {
  const permissionKeys = workspace.permissions;
  const partner = partnerQuery.partner;

  if (drawerRoute.kind === "create") {
    return (
      <PartnerFormPane
        workspace={workspace}
        mode="create"
        partner={null}
        onCancel={callbacks.onClose}
        onSaved={callbacks.onCreated}
      />
    );
  }

  if (drawerRoute.kind === "list") return null;

  if (partnerQuery.fetching && !partner)
    return <PartnerLoadingPane onClose={callbacks.onClose} />;
  if (partnerQuery.error)
    return (
      <PartnerErrorPane
        onClose={callbacks.onClose}
        onRetry={partnerQuery.refetch}
      />
    );
  if (!partner) return <PartnerNotFoundPane onClose={callbacks.onClose} />;

  if (drawerRoute.kind === "editPartner") {
    return (
      <PartnerFormPane
        workspace={workspace}
        mode="edit"
        partner={partner}
        onCancel={() => callbacks.onOpenTab(partner.id, "details")}
        onSaved={(partnerId) => {
          partnerQuery.refetch();
          callbacks.onOpenTab(partnerId, "details");
        }}
      />
    );
  }

  if (drawerRoute.kind === "createContact") {
    return (
      <PartnerContactFormPane
        partner={partner}
        mode="create"
        contact={null}
        onCancel={() => callbacks.onOpenTab(partner.id, "contacts")}
        onSaved={() => {
          partnerQuery.refetch();
          callbacks.onOpenTab(partner.id, "contacts");
        }}
      />
    );
  }

  if (drawerRoute.kind === "editContact") {
    const contact =
      partner.contacts.find(
        (candidate) => candidate.id === drawerRoute.contactId,
      ) ?? null;
    return (
      <PartnerContactFormPane
        partner={partner}
        mode="edit"
        contact={contact}
        onCancel={() => callbacks.onOpenTab(partner.id, "contacts")}
        onSaved={() => {
          partnerQuery.refetch();
          callbacks.onOpenTab(partner.id, "contacts");
        }}
      />
    );
  }

  const canViewContacts = canViewPartnerContacts(permissionKeys);
  const canViewActivity = canViewPartnerActivity(permissionKeys);
  return (
    <>
      <PartnerHeader
        workspace={workspace}
        partner={partner}
        activeTab={drawerRoute.tab}
        canViewContacts={canViewContacts}
        canViewActivity={canViewActivity}
        onClose={callbacks.onClose}
      />
      <div className="min-h-0 flex-1 overflow-auto">
        {drawerRoute.tab === "activity" && canViewActivity ? (
          <PartnerActivityTab workspace={workspace} partnerId={partner.id} />
        ) : drawerRoute.tab === "contacts" && canViewContacts ? (
          <PartnerContactsTab
            partner={partner}
            canCreate={
              canCreatePartnerContacts(permissionKeys) &&
              partner.status === "ACTIVE"
            }
            canUpdate={
              canUpdatePartnerContacts(permissionKeys) &&
              partner.status === "ACTIVE"
            }
            canArchive={
              canArchivePartnerContacts(permissionKeys) &&
              partner.status === "ACTIVE"
            }
            canRestore={
              canRestorePartnerContacts(permissionKeys) &&
              partner.status === "ACTIVE"
            }
            onAdd={() => callbacks.onOpenCreateContact(partner.id)}
            onEdit={(contactId) =>
              callbacks.onOpenEditContact(partner.id, contactId)
            }
            onChanged={partnerQuery.refetch}
          />
        ) : (
          <PartnerDetailsTab
            partner={partner}
            canEdit={
              canUpdatePartners(permissionKeys) && partner.status === "ACTIVE"
            }
            canArchive={
              canArchivePartners(permissionKeys) && partner.status === "ACTIVE"
            }
            canRestore={
              canRestorePartners(permissionKeys) &&
              partner.status === "ARCHIVED"
            }
            onEdit={() => callbacks.onOpenEdit(partner.id)}
            onChanged={callbacks.onChanged}
          />
        )}
      </div>
    </>
  );
};

const PartnerHeader = ({
  workspace,
  partner,
  activeTab,
  canViewContacts,
  canViewActivity,
  onClose,
}: {
  workspace: ActiveWorkspace;
  partner: PartnerDetailRecord;
  activeTab: "details" | "contacts" | "activity";
  canViewContacts: boolean;
  canViewActivity: boolean;
  onClose: () => void;
}) => {
  const t = useTranslation();
  return (
    <>
      <MemberDrawerHeader
        title={partner.name}
        email={getPrimaryContactSummary(partner.contacts)}
        avatarSeed={partner.id}
        status={<PartnerStatusBadge status={partner.status} />}
        meta={[t(partnerTypeLabelKey(partner.type))]}
        onClose={onClose}
      />
      <div className="flex shrink-0 gap-5 border-border-1 border-b px-5">
        <PartnerTabLink
          workspaceSlug={workspace.slug}
          partnerId={partner.id}
          tab="details"
          active={activeTab === "details"}
        >
          {t("partners.drawer.details")}
        </PartnerTabLink>
        {canViewContacts ? (
          <PartnerTabLink
            workspaceSlug={workspace.slug}
            partnerId={partner.id}
            tab="contacts"
            active={activeTab === "contacts"}
          >
            {t("partners.drawer.contacts")}{" "}
            <span className="rounded-full bg-brand-soft px-1.5 text-brand-soft-fg text-xxs">
              {partner.contacts.filter((c) => c.status === "ACTIVE").length}
            </span>
          </PartnerTabLink>
        ) : null}
        {canViewActivity ? (
          <PartnerTabLink
            workspaceSlug={workspace.slug}
            partnerId={partner.id}
            tab="activity"
            active={activeTab === "activity"}
          >
            {t("partners.drawer.activity")}
          </PartnerTabLink>
        ) : null}
      </div>
    </>
  );
};

const PartnerTabLink = ({
  workspaceSlug,
  partnerId,
  tab,
  active,
  children,
}: {
  workspaceSlug: string;
  partnerId: string;
  tab: "details" | "contacts" | "activity";
  active: boolean;
  children: ReactNode;
}) => (
  <DrawerTabLink
    active={active}
    to="/$workspaceSlug/partners/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
    params={{
      workspaceSlug,
      drawerSegment: partnerId,
      drawerDetailSegment: tab === "details" ? undefined : tab,
      drawerTabSegment: undefined,
    }}
    search={(current) => current}
  >
    {children}
  </DrawerTabLink>
);

const PartnerDetailsTab = ({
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
                  {displayWebsite(partner.website)}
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
              value: formatLastUpdated(partner.updatedAt, t),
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

const PartnerContactsTab = ({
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
            {initials(formatContactName(contact))}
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

const PartnerActivityTab = ({
  workspace,
  partnerId,
}: {
  workspace: ActiveWorkspace;
  partnerId: string;
}) => {
  const t = useTranslation();
  const activity = usePartnerActivity({ partnerId });
  const groups = groupActivityByPeriod(activity.rows, new Date());
  const actorOptionsById = useMemo(
    () => buildActorOptions(activity.rows),
    [activity.rows],
  );
  const formatContext = useMemo<ActivityFormatContext>(
    () => ({ actors: Array.from(actorOptionsById.values()) }),
    [actorOptionsById],
  );

  if (activity.error) {
    return (
      <div className="px-5 pt-4">
        <AlertMessage title={t("partners.drawer.errorTitle")}>
          {t("partners.errors.unknown")}
        </AlertMessage>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-2"
          onClick={activity.refetch}
        >
          {t("partners.list.retry")}
        </Button>
      </div>
    );
  }

  if (activity.fetching && activity.rows.length === 0) {
    return (
      <div className="px-5 py-4 text-sm text-text-3">{t("common.loading")}</div>
    );
  }

  if (!activity.fetching && activity.rows.length === 0) {
    return (
      <div className="px-5 py-8 text-center">
        <div className="font-medium text-sm">
          {t("partners.drawer.activityEmptyTitle")}
        </div>
        <p className="mt-1 text-sm text-text-3">
          {t("partners.drawer.activityEmptyDescription")}
        </p>
      </div>
    );
  }

  return (
    <div className="px-5 py-4">
      <ActivityTimeline
        actorOptionsById={actorOptionsById}
        formatContext={formatContext}
        groups={groups}
        workspaceSlug={workspace.slug}
      />
      {activity.hasNextPage ? (
        <div className="flex justify-center pt-3">
          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={activity.loadingMore}
            onClick={activity.loadMore}
          >
            {activity.loadingMore
              ? t("common.loading")
              : t("partners.drawer.activityLoadMore")}
          </Button>
        </div>
      ) : null}
    </div>
  );
};

const PartnerFormPane = ({
  workspace,
  mode,
  partner,
  onCancel,
  onSaved,
}: {
  workspace: ActiveWorkspace;
  mode: "create" | "edit";
  partner: PartnerDetailRecord | null;
  onCancel: () => void;
  onSaved: (partnerId: string) => void;
}) => {
  const t = useTranslation();
  const [draft, setDraft] = useState<PartnerDraft>(() =>
    partner ? partnerDraftFromRecord(partner) : emptyPartnerDraft(),
  );
  const [error, setError] = useState<string | null>(null);
  const create = useCreatePartner(workspace.id);
  const update = useUpdatePartner();
  const saving = create.fetching || update.fetching;

  useEffect(() => {
    setDraft(partner ? partnerDraftFromRecord(partner) : emptyPartnerDraft());
    setError(null);
  }, [partner]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.name.trim()) {
      setError(t("partners.validation.partnerNameRequired"));
      return;
    }
    const input = partnerDraftToMutationInput(draft);
    const action =
      mode === "create" || !partner
        ? create.createPartner(input)
        : update.updatePartner(partner.id, input);
    void action
      .then((saved) => {
        if (!saved) {
          throw new Error("Partner mutation returned no partner.");
        }
        toast.success(
          t(
            mode === "create"
              ? "partners.toast.created"
              : "partners.toast.updated",
          ),
        );
        onSaved(saved.id);
      })
      .catch(() => {
        toast.error(t("partners.errors.unknown"));
      });
  };

  return (
    <form className="flex min-h-0 flex-1 flex-col" onSubmit={submit}>
      <EditorHeader
        title={t(
          mode === "create"
            ? "partners.drawer.createTitle"
            : "partners.drawer.editTitle",
        )}
        description={t(
          mode === "create"
            ? "partners.drawer.createDescription"
            : "partners.drawer.editDescription",
        )}
        onClose={onCancel}
      />
      <div className="min-h-0 flex-1 overflow-auto px-5 py-4">
        <PartnerFormFields draft={draft} onChange={setDraft} />
        {error ? (
          <p className="mt-3 text-destructive text-sm">{error}</p>
        ) : null}
      </div>
      <EditorFooter
        submitLabel={t(
          mode === "create"
            ? "partners.actions.create"
            : "partners.actions.save",
        )}
        saving={saving}
        onCancel={onCancel}
      />
    </form>
  );
};

const PartnerContactFormPane = ({
  partner,
  mode,
  contact,
  onCancel,
  onSaved,
}: {
  partner: PartnerDetailRecord;
  mode: "create" | "edit";
  contact: PartnerContactRecord | null;
  onCancel: () => void;
  onSaved: () => void;
}) => {
  const t = useTranslation();
  const [draft, setDraft] = useState<PartnerContactDraft>(() =>
    contact ? contactDraftFromRecord(contact) : emptyContactDraft(),
  );
  const [error, setError] = useState<string | null>(null);
  const create = useCreatePartnerContact();
  const update = useUpdatePartnerContact();
  const saving = create.fetching || update.fetching;

  useEffect(() => {
    setDraft(contact ? contactDraftFromRecord(contact) : emptyContactDraft());
    setError(null);
  }, [contact]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.firstName.trim()) {
      setError(t("partners.validation.contactFirstNameRequired"));
      return;
    }
    const input = contactDraftToMutationInput(draft);
    const action =
      mode === "create" || !contact
        ? create.createPartnerContact(partner.id, input)
        : update.updatePartnerContact(contact.id, input);
    void action
      .then(() => {
        toast.success(
          t(
            mode === "create"
              ? "partners.toast.contactCreated"
              : "partners.toast.contactUpdated",
          ),
        );
        onSaved();
      })
      .catch(() => toast.error(t("partners.errors.unknown")));
  };

  if (mode === "edit" && !contact) {
    return <PartnerNotFoundPane onClose={onCancel} />;
  }

  return (
    <form className="flex min-h-0 flex-1 flex-col" onSubmit={submit}>
      <EditorHeader
        title={t(
          mode === "create"
            ? "partners.actions.addContact"
            : "partners.actions.editContact",
        )}
        description={partner.name}
        onClose={onCancel}
      />
      <div className="min-h-0 flex-1 overflow-auto px-5 py-4">
        <ContactFormFields draft={draft} onChange={setDraft} />
        {error ? (
          <p className="mt-3 text-destructive text-sm">{error}</p>
        ) : null}
      </div>
      <EditorFooter
        submitLabel={t(
          mode === "create"
            ? "partners.actions.addContact"
            : "partners.actions.save",
        )}
        saving={saving}
        onCancel={onCancel}
      />
    </form>
  );
};

const PartnerFormFields = ({
  draft,
  onChange,
}: {
  draft: PartnerDraft;
  onChange: (draft: PartnerDraft) => void;
}) => {
  const t = useTranslation();
  const set = (patch: Partial<PartnerDraft>) =>
    onChange({ ...draft, ...patch });
  return (
    <div className="grid gap-4">
      <Field
        label={t("partners.fields.partnerName")}
        required
        help={t("partners.fields.partnerNameHelp")}
      >
        <Input
          value={draft.name}
          placeholder={t("partners.placeholders.partnerName")}
          onChange={(event) => set({ name: event.currentTarget.value })}
        />
      </Field>
      <Field label={t("partners.fields.type")} required>
        <Select
          value={draft.type}
          onValueChange={(type) =>
            type && set({ type: type as PartnerDraft["type"] })
          }
        >
          <SelectTrigger>
            <SelectValue placeholder={t("partners.placeholders.type")} />
          </SelectTrigger>
          <SelectContent>
            {PARTNER_TYPE_VALUES.map((type) => (
              <SelectItem key={type} value={type}>
                {t(partnerTypeLabelKey(type))}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field label={optionalLabel(t("partners.fields.website"), t)}>
        <Input
          value={draft.website}
          placeholder={t("partners.placeholders.website")}
          onChange={(event) => set({ website: event.currentTarget.value })}
        />
      </Field>
      <Field
        label={optionalLabel(t("partners.fields.emailDomain"), t)}
        help={t("partners.fields.emailDomainHelp")}
      >
        <Input
          value={draft.emailDomain}
          placeholder={t("partners.placeholders.emailDomain")}
          onChange={(event) => set({ emailDomain: event.currentTarget.value })}
        />
      </Field>
      <Field label={optionalLabel(t("partners.fields.phone"), t)}>
        <Input
          value={draft.phone}
          placeholder={t("partners.placeholders.phone")}
          onChange={(event) => set({ phone: event.currentTarget.value })}
        />
      </Field>
      <Field label={optionalLabel(t("partners.fields.notes"), t)}>
        <Textarea
          value={draft.notes}
          placeholder={t("partners.placeholders.notes")}
          className="min-h-24"
          onChange={(event) => set({ notes: event.currentTarget.value })}
        />
      </Field>
    </div>
  );
};

const ContactFormFields = ({
  draft,
  onChange,
}: {
  draft: PartnerContactDraft;
  onChange: (draft: PartnerContactDraft) => void;
}) => {
  const t = useTranslation();
  const set = (patch: Partial<PartnerContactDraft>) =>
    onChange({ ...draft, ...patch });
  return (
    <div className="grid gap-4">
      <Field label={t("partners.fields.firstName")} required>
        <Input
          value={draft.firstName}
          placeholder={t("partners.placeholders.firstName")}
          onChange={(event) => set({ firstName: event.currentTarget.value })}
        />
      </Field>
      <Field label={optionalLabel(t("partners.fields.lastName"), t)}>
        <Input
          value={draft.lastName}
          placeholder={t("partners.placeholders.lastName")}
          onChange={(event) => set({ lastName: event.currentTarget.value })}
        />
      </Field>
      <Field label={optionalLabel(t("partners.fields.email"), t)}>
        <Input
          value={draft.email}
          placeholder={t("partners.placeholders.email")}
          onChange={(event) => set({ email: event.currentTarget.value })}
        />
      </Field>
      <Field label={optionalLabel(t("partners.fields.phone"), t)}>
        <Input
          value={draft.phone}
          placeholder={t("partners.placeholders.phone")}
          onChange={(event) => set({ phone: event.currentTarget.value })}
        />
      </Field>
      <Field label={optionalLabel(t("partners.fields.role"), t)}>
        <Input
          value={draft.role}
          placeholder={t("partners.placeholders.role")}
          onChange={(event) => set({ role: event.currentTarget.value })}
        />
      </Field>
      <Label className="items-start rounded-lg border border-border-1 bg-surface px-3 py-3">
        <Checkbox
          checked={draft.isPrimary}
          onCheckedChange={(checked) => set({ isPrimary: checked === true })}
        />
        <span className="grid gap-1">
          <span>{t("partners.fields.primaryContact")}</span>
          <span className="font-normal text-text-3 text-xs">
            {t("partners.fields.primaryContactHelp")}
          </span>
        </span>
      </Label>
      <Field label={optionalLabel(t("partners.fields.notes"), t)}>
        <Textarea
          value={draft.notes}
          placeholder={t("partners.placeholders.contactNotes")}
          className="min-h-24"
          onChange={(event) => set({ notes: event.currentTarget.value })}
        />
      </Field>
    </div>
  );
};

const Field = ({
  label,
  required,
  help,
  children,
}: {
  label: string;
  required?: boolean;
  help?: string;
  children: ReactNode;
}) => (
  <div className="grid gap-1.5">
    <Label className="text-sm text-text-2">
      {label}
      {required ? <span className="text-destructive">*</span> : null}
    </Label>
    {children}
    {help ? <p className="text-xs text-text-3">{help}</p> : null}
  </div>
);

const EditorHeader = ({
  title,
  description,
  onClose,
}: {
  title: string;
  description: string;
  onClose: () => void;
}) => {
  const t = useTranslation();
  return (
    <div className="flex shrink-0 items-start justify-between gap-3 border-border-1 border-b px-5 py-4">
      <div className="min-w-0">
        <h2 className="truncate font-semibold text-lg leading-6">{title}</h2>
        <p className="mt-0.5 text-sm text-text-3">{description}</p>
      </div>
      <Button type="button" variant="ghost" size="icon-sm" onClick={onClose}>
        <span className="sr-only">{t("partners.drawer.close")}</span>
        <XIcon className="size-4" aria-hidden="true" />
      </Button>
    </div>
  );
};

const EditorFooter = ({
  submitLabel,
  saving,
  onCancel,
}: {
  submitLabel: string;
  saving: boolean;
  onCancel: () => void;
}) => {
  const t = useTranslation();
  return (
    <div className="flex shrink-0 items-center justify-between border-border-1 border-t bg-surface-2 px-5 py-3">
      <span className="text-sm text-text-3">{t("partners.actions.save")}</span>
      <div className="flex items-center gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t("partners.actions.cancel")}
        </Button>
        <Button type="submit" disabled={saving}>
          {submitLabel}
        </Button>
      </div>
    </div>
  );
};

const PartnerLoadingPane = ({ onClose }: { onClose: () => void }) => {
  const t = useTranslation();
  return (
    <>
      <EditorHeader
        title={t("partners.drawer.loadingTitle")}
        description={t("common.loading")}
        onClose={onClose}
      />
      <div className="px-5 py-4 text-sm text-text-3">{t("common.loading")}</div>
    </>
  );
};

const PartnerErrorPane = ({
  onClose,
  onRetry,
}: {
  onClose: () => void;
  onRetry: () => void;
}) => {
  const t = useTranslation();
  return (
    <>
      <EditorHeader
        title={t("partners.drawer.errorTitle")}
        description={t("partners.errors.unknown")}
        onClose={onClose}
      />
      <div className="px-5 py-4">
        <AlertMessage title={t("partners.drawer.errorTitle")}>
          {t("partners.errors.unknown")}
        </AlertMessage>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={onRetry}
        >
          {t("partners.list.retry")}
        </Button>
      </div>
    </>
  );
};

const PartnerNotFoundPane = ({ onClose }: { onClose: () => void }) => {
  const t = useTranslation();
  return (
    <>
      <EditorHeader
        title={t("partners.drawer.notFoundTitle")}
        description={t("partners.errors.unknown")}
        onClose={onClose}
      />
      <div className="px-5 py-4">
        <AlertMessage title={t("partners.drawer.notFoundTitle")}>
          {t("partners.errors.unknown")}
        </AlertMessage>
      </div>
    </>
  );
};

const optionalLabel = (label: string, t: ReturnType<typeof useTranslation>) =>
  `${label} (${t("partners.fields.optional")})`;

const displayWebsite = (website: string): string =>
  website
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/$/, "");

const initials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "P";

const formatLastUpdated = (
  value: string,
  t: ReturnType<typeof useTranslation>,
): string => {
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

const buildActorOptions = (
  rows: readonly PartnerActivityNode[],
): ReadonlyMap<string, ActorOption> => {
  const actors = new Map<string, ActorOption>();
  for (const row of rows) {
    if (row.actorUserId && row.actorLabel) {
      actors.set(row.actorUserId, {
        id: row.actorUserId,
        label: row.actorLabel,
        membershipId: null,
      });
    }
  }
  return actors;
};
