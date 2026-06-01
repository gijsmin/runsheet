import { useTranslation } from "@runsheet/i18n";
import { Checkbox } from "@runsheet/ui/components/ui/checkbox";
import { Input } from "@runsheet/ui/components/ui/input";
import { Label } from "@runsheet/ui/components/ui/label";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { optionalPartnerFieldLabel } from "@/modules/partners/lib/partner-drawer-display";
import type { PartnerContactDraft } from "@/modules/partners/lib/partner-form";
import { EditorField } from "./editor-shell";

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
      <EditorField label={t("partners.fields.firstName")} required>
        <Input
          value={draft.firstName}
          placeholder={t("partners.placeholders.firstName")}
          onChange={(event) => set({ firstName: event.currentTarget.value })}
        />
      </EditorField>
      <EditorField
        label={optionalPartnerFieldLabel(t("partners.fields.lastName"), t)}
      >
        <Input
          value={draft.lastName}
          placeholder={t("partners.placeholders.lastName")}
          onChange={(event) => set({ lastName: event.currentTarget.value })}
        />
      </EditorField>
      <EditorField
        label={optionalPartnerFieldLabel(t("partners.fields.email"), t)}
      >
        <Input
          value={draft.email}
          placeholder={t("partners.placeholders.email")}
          onChange={(event) => set({ email: event.currentTarget.value })}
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
        label={optionalPartnerFieldLabel(t("partners.fields.role"), t)}
      >
        <Input
          value={draft.role}
          placeholder={t("partners.placeholders.role")}
          onChange={(event) => set({ role: event.currentTarget.value })}
        />
      </EditorField>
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
      <EditorField
        label={optionalPartnerFieldLabel(t("partners.fields.notes"), t)}
      >
        <Textarea
          value={draft.notes}
          placeholder={t("partners.placeholders.contactNotes")}
          className="min-h-24"
          onChange={(event) => set({ notes: event.currentTarget.value })}
        />
      </EditorField>
    </div>
  );
};
