import { useTranslation } from "@runsheet/i18n";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@runsheet/ui/components/ui/sheet";
import { useEffect, useMemo, useReducer, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Form } from "@/components/form/form";
import { coerceAppError } from "@/lib/app-error";
import { useFormErrorHandlers } from "@/lib/form-errors";
import type {
  CreateAttendeeInput,
  useAttendeeMutations,
} from "@/modules/attendees/api/use-attendee-mutations";
import { AttendeeCreateCustomFieldsSection } from "@/modules/attendees/components/attendee-create-form/custom-fields-section";
import { AttendeeCreateFooter } from "@/modules/attendees/components/attendee-create-form/footer";
import { AttendeeCreateIdentityFields } from "@/modules/attendees/components/attendee-create-form/identity-fields";
import { AttendeeCreateSection } from "@/modules/attendees/components/attendee-create-form/section";
import type {
  CreateAttendeeResult,
  GuestlistWithFields,
} from "@/modules/attendees/components/attendee-create-form/types";
import {
  type AttendeeIdentityDraft,
  buildCreateInput,
  buildFieldValueState,
  type FieldValueErrors,
  fieldValueReducer,
  getActiveCustomFields,
  normalizeFieldValues,
  validateAttendeeIdentity,
} from "@/modules/attendees/lib/attendee-form-model";

type AttendeeCreateFormProps = {
  open: boolean;
  guestlists: readonly GuestlistWithFields[];
  createAttendee: ReturnType<typeof useAttendeeMutations>["createAttendee"];
  onClose: () => void;
  /** The created attendee, used to open its clean URL (display id + guestlist). */
  onCreated: (attendee: CreateAttendeeResult) => void;
};

/**
 * Create-attendee drawer form. Mirrors the guestlist custom-field drawer
 * precedent (`custom-field-drawer.tsx`): a `Sheet` with header + scrollable body
 * + pinned footer, React Hook Form for the identity fields, and manual
 * validation. Custom-field values use the shared `attendee-field-editor` +
 * reducer; the selected guestlist's ACTIVE fields are rendered (all of them,
 * including empties). Submits via the Task 09 `createAttendee` hook; the cache
 * invalidation declared there refreshes the list/detail (spec 0029 §UI Notes).
 */
export const AttendeeCreateForm = ({
  open,
  guestlists,
  createAttendee,
  onClose,
  onCreated,
}: AttendeeCreateFormProps) => {
  const t = useTranslation();
  const { applyServerError } = useFormErrorHandlers();

  const form = useForm<AttendeeIdentityDraft>({
    defaultValues: { name: "", email: "", guestlistId: "" },
    mode: "onSubmit",
  });
  const selectedGuestlistId = form.watch("guestlistId");

  const activeFields = useMemo(() => {
    const guestlist = guestlists.find(
      (entry) => entry.id === selectedGuestlistId,
    );
    return guestlist ? getActiveCustomFields(guestlist.customFields) : [];
  }, [guestlists, selectedGuestlistId]);

  const [fieldValues, dispatch] = useReducer(
    fieldValueReducer,
    {} as ReturnType<typeof fieldValueReducer>,
  );
  const [fieldErrors, setFieldErrors] = useState<FieldValueErrors>({});

  // Reset identity + value state whenever the drawer opens.
  useEffect(() => {
    if (!open) return;
    form.reset({ name: "", email: "", guestlistId: "" });
    setFieldErrors({});
  }, [open, form]);

  // Re-seed the value editor when the selected guestlist changes (each guestlist
  // has its own active fields); start every field empty for a create.
  useEffect(() => {
    dispatch({ type: "reset", state: buildFieldValueState(activeFields) });
    setFieldErrors({});
  }, [activeFields]);

  const submitting = form.formState.isSubmitting;

  const onSubmit = async (draft: AttendeeIdentityDraft) => {
    const identityErrors = validateAttendeeIdentity(draft, {
      requireGuestlist: true,
    });
    if (identityErrors.name) {
      form.setError("name", {
        type: "manual",
        message: t(identityErrors.name),
      });
    }
    if (identityErrors.email) {
      form.setError("email", {
        type: "manual",
        message: t(identityErrors.email),
      });
    }
    if (identityErrors.guestlistId) {
      form.setError("guestlistId", {
        type: "manual",
        message: t(identityErrors.guestlistId),
      });
    }
    if (Object.keys(identityErrors).length > 0) return;

    const normalized = normalizeFieldValues(activeFields, fieldValues, t);
    if (!normalized.ok) {
      setFieldErrors(normalized.errors);
      return;
    }
    setFieldErrors({});

    const input: CreateAttendeeInput = buildCreateInput(
      draft,
      normalized.entries,
    );

    try {
      const created = await createAttendee(input);
      onClose();
      if (created) onCreated(created);
    } catch (error) {
      const appError = coerceAppError(error);
      if (appError?.path?.[0] === "email") {
        form.setError("email", {
          type: "server",
          message: t("attendees.formErrors.emailInvalid"),
        });
        return;
      }
      if (appError?.path?.[0] === "name") {
        form.setError("name", {
          type: "server",
          message: t("attendees.formErrors.nameRequired"),
        });
        return;
      }
      applyServerError(form, appError, {
        messages: { fallback: "attendees.formErrors.unknown" },
      });
      toast.error(t("attendees.formErrors.unknown"));
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <SheetContent className="w-full gap-0 overflow-hidden p-0 sm:max-w-xl">
        <SheetHeader className="border-border-1 border-b px-5 py-4">
          <SheetTitle className="font-semibold text-sm">
            {t("attendees.form.createTitle")}
          </SheetTitle>
          <SheetDescription className="text-text-3 text-xs">
            {t("attendees.form.createDescription")}
          </SheetDescription>
        </SheetHeader>

        <Form
          form={form}
          onSubmit={onSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
            <AttendeeCreateSection title={t("attendees.form.identityTitle")}>
              <AttendeeCreateIdentityFields
                form={form}
                guestlists={guestlists}
                submitting={submitting}
              />
            </AttendeeCreateSection>

            <AttendeeCreateCustomFieldsSection
              activeFields={activeFields}
              disabled={submitting}
              errors={fieldErrors}
              selectedGuestlistId={selectedGuestlistId}
              values={fieldValues}
              dispatch={dispatch}
            />
          </div>

          <AttendeeCreateFooter submitting={submitting} onCancel={onClose} />
        </Form>
      </SheetContent>
    </Sheet>
  );
};
