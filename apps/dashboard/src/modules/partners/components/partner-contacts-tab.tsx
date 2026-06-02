import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { PlusIcon } from "lucide-react";
import { DrawerSection } from "@/components/drawer/drawer-section";
import type { PartnerDetailRecord } from "@/modules/partners/api/use-partner-detail";
import { PartnerContactCard } from "@/modules/partners/components/partner-contacts-tab/contact-card";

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
            <PartnerContactCard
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
              <PartnerContactCard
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
