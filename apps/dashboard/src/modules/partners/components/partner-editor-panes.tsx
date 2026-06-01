import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { Checkbox } from "@runsheet/ui/components/ui/checkbox";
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
import { XIcon } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { toast } from "sonner";
import { useCreatePartner } from "@/modules/partners/api/use-create-partner";
import { useCreatePartnerContact } from "@/modules/partners/api/use-create-partner-contact";
import type { PartnerDetailRecord } from "@/modules/partners/api/use-partner-detail";
import { useUpdatePartner } from "@/modules/partners/api/use-update-partner";
import { useUpdatePartnerContact } from "@/modules/partners/api/use-update-partner-contact";
import { partnerTypeLabelKey } from "@/modules/partners/lib/partner-badges";
import { optionalPartnerFieldLabel } from "@/modules/partners/lib/partner-drawer-display";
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
import { PARTNER_TYPE_VALUES } from "@/modules/partners/lib/partner-types";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import type { PartnerContactRecord } from "./partner-drawer-types";

export const PartnerFormPane = ({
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

export const PartnerContactFormPane = ({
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
      <Field label={optionalPartnerFieldLabel(t("partners.fields.website"), t)}>
        <Input
          value={draft.website}
          placeholder={t("partners.placeholders.website")}
          onChange={(event) => set({ website: event.currentTarget.value })}
        />
      </Field>
      <Field
        label={optionalPartnerFieldLabel(t("partners.fields.emailDomain"), t)}
        help={t("partners.fields.emailDomainHelp")}
      >
        <Input
          value={draft.emailDomain}
          placeholder={t("partners.placeholders.emailDomain")}
          onChange={(event) => set({ emailDomain: event.currentTarget.value })}
        />
      </Field>
      <Field label={optionalPartnerFieldLabel(t("partners.fields.phone"), t)}>
        <Input
          value={draft.phone}
          placeholder={t("partners.placeholders.phone")}
          onChange={(event) => set({ phone: event.currentTarget.value })}
        />
      </Field>
      <Field label={optionalPartnerFieldLabel(t("partners.fields.notes"), t)}>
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
      <Field
        label={optionalPartnerFieldLabel(t("partners.fields.lastName"), t)}
      >
        <Input
          value={draft.lastName}
          placeholder={t("partners.placeholders.lastName")}
          onChange={(event) => set({ lastName: event.currentTarget.value })}
        />
      </Field>
      <Field label={optionalPartnerFieldLabel(t("partners.fields.email"), t)}>
        <Input
          value={draft.email}
          placeholder={t("partners.placeholders.email")}
          onChange={(event) => set({ email: event.currentTarget.value })}
        />
      </Field>
      <Field label={optionalPartnerFieldLabel(t("partners.fields.phone"), t)}>
        <Input
          value={draft.phone}
          placeholder={t("partners.placeholders.phone")}
          onChange={(event) => set({ phone: event.currentTarget.value })}
        />
      </Field>
      <Field label={optionalPartnerFieldLabel(t("partners.fields.role"), t)}>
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
      <Field label={optionalPartnerFieldLabel(t("partners.fields.notes"), t)}>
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

export const PartnerLoadingPane = ({ onClose }: { onClose: () => void }) => {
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

export const PartnerErrorPane = ({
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

export const PartnerNotFoundPane = ({ onClose }: { onClose: () => void }) => {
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
