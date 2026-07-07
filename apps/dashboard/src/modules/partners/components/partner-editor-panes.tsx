import { useTranslation } from "@runsheet/i18n";
import { type FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { useCreatePartner } from "@/modules/partners/api/use-create-partner";
import { useCreatePartnerContact } from "@/modules/partners/api/use-create-partner-contact";
import type { PartnerDetailRecord } from "@/modules/partners/api/use-partner-detail";
import { useUpdatePartner } from "@/modules/partners/api/use-update-partner";
import { useUpdatePartnerContact } from "@/modules/partners/api/use-update-partner-contact";
import {
  contactDraftFromRecord,
  contactDraftToMutationInput,
  emptyContactDraft,
  emptyPartnerDraft,
  type PartnerContactDraft,
  type PartnerDraft,
  partnerDraftFromRecord,
  partnerDraftToMutationInput,
  validatePartnerContactDraft,
  validatePartnerDraft,
} from "@/modules/partners/lib/partner-form";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import type { PartnerContactRecord } from "./partner-drawer-types";
import { ContactFormFields } from "./partner-editor-panes/contact-form-fields";
import {
  EditorFooter,
  EditorHeader,
} from "./partner-editor-panes/editor-shell";
import { PartnerNotFoundPane } from "./partner-editor-panes/fallback-panes";
import { PartnerFormFields } from "./partner-editor-panes/partner-form-fields";

export {
  PartnerErrorPane,
  PartnerLoadingPane,
  PartnerNotFoundPane,
} from "./partner-editor-panes/fallback-panes";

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
    const validation = validatePartnerDraft(draft);
    if (!validation.ok) {
      setError(t(validation.errorKey));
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
          <p className="mt-3 text-destructive text-sm" role="alert">
            {error}
          </p>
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
    const validation = validatePartnerContactDraft(draft);
    if (!validation.ok) {
      setError(t(validation.errorKey));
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
          <p className="mt-3 text-destructive text-sm" role="alert">
            {error}
          </p>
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
