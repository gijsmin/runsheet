import { useTranslation } from "@runsheet/i18n";
import { Checkbox } from "@runsheet/ui/components/ui/checkbox";
import { Label } from "@runsheet/ui/components/ui/label";
import { optionalPartnerFieldLabel } from "@/modules/partners/lib/partner-drawer-display";
import type { PartnerContactDraft } from "@/modules/partners/lib/partner-form";
import { DraftInputField, DraftTextareaField } from "./draft-fields";

export const ContactFormFields = ({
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
      <DraftInputField
        draft={draft}
        field="firstName"
        label={t("partners.fields.firstName")}
        placeholder={t("partners.placeholders.firstName")}
        required
        onChange={onChange}
      />
      <DraftInputField
        draft={draft}
        field="lastName"
        label={optionalPartnerFieldLabel(t("partners.fields.lastName"), t)}
        placeholder={t("partners.placeholders.lastName")}
        onChange={onChange}
      />
      <DraftInputField
        draft={draft}
        field="email"
        label={optionalPartnerFieldLabel(t("partners.fields.email"), t)}
        placeholder={t("partners.placeholders.email")}
        onChange={onChange}
      />
      <DraftInputField
        draft={draft}
        field="phone"
        label={optionalPartnerFieldLabel(t("partners.fields.phone"), t)}
        placeholder={t("partners.placeholders.phone")}
        onChange={onChange}
      />
      <DraftInputField
        draft={draft}
        field="role"
        label={optionalPartnerFieldLabel(t("partners.fields.role"), t)}
        placeholder={t("partners.placeholders.role")}
        onChange={onChange}
      />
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
      <DraftTextareaField
        draft={draft}
        field="notes"
        label={optionalPartnerFieldLabel(t("partners.fields.notes"), t)}
        placeholder={t("partners.placeholders.contactNotes")}
        onChange={onChange}
      />
    </div>
  );
};
