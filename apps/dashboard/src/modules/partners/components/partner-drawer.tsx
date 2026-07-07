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
        onSaved={(partnerId) => {
          // Refresh the list before navigating so the new row appears without a
          // reload, like archive/restore.
          callbacks.onChanged();
          callbacks.onCreated(partnerId);
        }}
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

  const canViewContacts = permissionKeys.includes("partner.contacts.view");
  const canViewActivity = permissionKeys.includes("partner.activity.view");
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
              permissionKeys.includes("partner.contacts.create") &&
              partner.status === "ACTIVE"
            }
            canUpdate={
              permissionKeys.includes("partner.contacts.update") &&
              partner.status === "ACTIVE"
            }
            canArchive={
              permissionKeys.includes("partner.contacts.archive") &&
              partner.status === "ACTIVE"
            }
            canRestore={
              permissionKeys.includes("partner.contacts.restore") &&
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
              permissionKeys.includes("partner.update") &&
              partner.status === "ACTIVE"
            }
            canArchive={
              permissionKeys.includes("partner.archive") &&
              partner.status === "ACTIVE"
            }
            canRestore={
              permissionKeys.includes("partner.restore") &&
              partner.status === "ARCHIVED"
            }
            onChanged={callbacks.onChanged}
          />
        )}
      </div>
    </>
  );
};

const findPartnerContact = (partner: PartnerDetailRecord, contactId: string) =>
  partner.contacts.find((candidate) => candidate.id === contactId) ?? null;
