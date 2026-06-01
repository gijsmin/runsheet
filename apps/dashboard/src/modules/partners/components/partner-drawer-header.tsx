import { useTranslation } from "@runsheet/i18n";
import type { ReactNode } from "react";
import { DrawerTabLink } from "@/components/drawer/drawer-tab-link";
import { MemberDrawerHeader } from "@/components/drawer/member-drawer-header";
import type { PartnerDetailRecord } from "@/modules/partners/api/use-partner-detail";
import { PartnerStatusBadge } from "@/modules/partners/components/partners-list-table";
import { partnerTypeLabelKey } from "@/modules/partners/lib/partner-badges";
import { getPrimaryContactSummary } from "@/modules/partners/lib/partner-row-model";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import type { PartnerDrawerTab } from "./partner-drawer-types";

export const PartnerHeader = ({
  workspace,
  partner,
  activeTab,
  canViewContacts,
  canViewActivity,
  onClose,
}: {
  workspace: ActiveWorkspace;
  partner: PartnerDetailRecord;
  activeTab: PartnerDrawerTab;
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
  tab: PartnerDrawerTab;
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
