import { useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { partnerTypeLabelKey } from "@/modules/partners/lib/partner-badges";
import { optionalPartnerFieldLabel } from "@/modules/partners/lib/partner-drawer-display";
import type { PartnerDraft } from "@/modules/partners/lib/partner-form";
import { PARTNER_TYPE_VALUES } from "@/modules/partners/lib/partner-types";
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
      <EditorField
        label={t("partners.fields.partnerName")}
        required
        help={t("partners.fields.partnerNameHelp")}
      >
        <Input
          value={draft.name}
          placeholder={t("partners.placeholders.partnerName")}
          onChange={(event) => set({ name: event.currentTarget.value })}
        />
      </EditorField>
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
      <EditorField
        label={optionalPartnerFieldLabel(t("partners.fields.website"), t)}
      >
        <Input
          value={draft.website}
          placeholder={t("partners.placeholders.website")}
          onChange={(event) => set({ website: event.currentTarget.value })}
        />
      </EditorField>
      <EditorField
        label={optionalPartnerFieldLabel(t("partners.fields.emailDomain"), t)}
        help={t("partners.fields.emailDomainHelp")}
      >
        <Input
          value={draft.emailDomain}
          placeholder={t("partners.placeholders.emailDomain")}
          onChange={(event) => set({ emailDomain: event.currentTarget.value })}
        />
      </EditorField>
      <EditorField
        label={optionalPartnerFieldLabel(t("partners.fields.phone"), t)}
      >
        <Input
          value={draft.phone}
          placeholder={t("partners.placeholders.phone")}
          onChange={(event) => set({ phone: event.currentTarget.value })}
        />
      </EditorField>
      <EditorField
        label={optionalPartnerFieldLabel(t("partners.fields.notes"), t)}
      >
        <Textarea
          value={draft.notes}
          placeholder={t("partners.placeholders.notes")}
          className="min-h-24"
          onChange={(event) => set({ notes: event.currentTarget.value })}
        />
      </EditorField>
    </div>
  );
};
