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
import type { PartnerDetailRecord } from "@/modules/partners/api/use-partner-detail";
import type { PartnersDrawerRoute } from "@/modules/partners/lib/parse-partner-route";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { PartnerActivityTab } from "./partner-activity-tab";
import { PartnerContactsTab } from "./partner-contacts-tab";
import { PartnerDetailsTab } from "./partner-details-tab";
import { PartnerHeader } from "./partner-drawer-header";
import type {
  PartnerDetailQuery,
  PartnerDrawerCallbacks,
} from "./partner-drawer-types";
import {
  PartnerContactFormPane,
  PartnerErrorPane,
  PartnerFormPane,
  PartnerLoadingPane,
  PartnerNotFoundPane,
} from "./partner-editor-panes";

export const PartnerDrawerFrame = ({
  workspace,
  drawerRoute,
  partnerQuery,
  callbacks,
}: {
  workspace: ActiveWorkspace;
  drawerRoute: PartnersDrawerRoute;
  partnerQuery: PartnerDetailQuery;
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

  if (partnerQuery.fetching && !partner) {
    return <PartnerLoadingPane onClose={callbacks.onClose} />;
  }
  if (partnerQuery.error) {
    return (
      <PartnerErrorPane
        onClose={callbacks.onClose}
        onRetry={partnerQuery.refetch}
      />
    );
  }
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
    const contact = findPartnerContact(partner, drawerRoute.contactId);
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

const findPartnerContact = (partner: PartnerDetailRecord, contactId: string) =>
  partner.contacts.find((candidate) => candidate.id === contactId) ?? null;
