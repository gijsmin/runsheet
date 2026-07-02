import { useTranslation } from "@runsheet/i18n";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { partnerTypeLabelKey } from "@/modules/partners/lib/partner-badges";
import { optionalPartnerFieldLabel } from "@/modules/partners/lib/partner-drawer-display";
import type { PartnerDraft } from "@/modules/partners/lib/partner-form";
import { PARTNER_TYPE_VALUES } from "@/modules/partners/lib/partner-types";
import { DraftInputField, DraftTextareaField } from "./draft-fields";
import { EditorField } from "./editor-shell";

export const PartnerFormFields = ({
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
      <DraftInputField
        draft={draft}
        field="name"
        label={t("partners.fields.partnerName")}
        placeholder={t("partners.placeholders.partnerName")}
        help={t("partners.fields.partnerNameHelp")}
        required
        onChange={onChange}
      />
      <EditorField label={t("partners.fields.type")} required>
        <Select
          value={draft.type}
          onValueChange={(type) =>
            type && set({ type: type as PartnerDraft["type"] })
          }
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder={t("partners.placeholders.type")}>
              {(value) =>
                value
                  ? t(partnerTypeLabelKey(value as PartnerDraft["type"]))
                  : null
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {PARTNER_TYPE_VALUES.map((type) => (
              <SelectItem key={type} value={type}>
                {t(partnerTypeLabelKey(type))}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </EditorField>
      <DraftInputField
        draft={draft}
        field="website"
        label={optionalPartnerFieldLabel(t("partners.fields.website"), t)}
        placeholder={t("partners.placeholders.website")}
        onChange={onChange}
      />
      <DraftInputField
        draft={draft}
        field="emailDomain"
        label={optionalPartnerFieldLabel(t("partners.fields.emailDomain"), t)}
        placeholder={t("partners.placeholders.emailDomain")}
        help={t("partners.fields.emailDomainHelp")}
        onChange={onChange}
      />
      <DraftInputField
        draft={draft}
        field="phone"
        label={optionalPartnerFieldLabel(t("partners.fields.phone"), t)}
        placeholder={t("partners.placeholders.phone")}
        onChange={onChange}
      />
      <DraftTextareaField
        draft={draft}
        field="notes"
        label={optionalPartnerFieldLabel(t("partners.fields.notes"), t)}
        placeholder={t("partners.placeholders.notes")}
        onChange={onChange}
      />
    </div>
  );
};
