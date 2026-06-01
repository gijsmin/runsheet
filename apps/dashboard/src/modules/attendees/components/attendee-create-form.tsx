import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Field,
  FieldError,
  FieldLabel,
} from "@runsheet/ui/components/ui/field";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@runsheet/ui/components/ui/sheet";
import { SaveIcon } from "lucide-react";
import { useEffect, useMemo, useReducer, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Form } from "@/components/form/form";
import { coerceAppError } from "@/lib/app-error";
import { useFormErrorHandlers } from "@/lib/form-errors";
import type {
  CreateAttendeeInput,
  useAttendeeMutations,
} from "@/modules/attendees/api/use-attendee-mutations";
import { AttendeeFieldEditor } from "@/modules/attendees/components/attendee-field-editor";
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
import type { GuestlistRecord } from "@/modules/guestlists/api/use-guestlists";

type GuestlistWithFields = Pick<
  GuestlistRecord,
  "id" | "name" | "customFields"
>;

type AttendeeCreateFormProps = {
  open: boolean;
  guestlists: readonly GuestlistWithFields[];
  createAttendee: ReturnType<typeof useAttendeeMutations>["createAttendee"];
  onClose: () => void;
  /** The created attendee, used to open its clean URL (display id + guestlist). */
  onCreated: (attendee: {
    displayId: string;
    guestlist: { slug: string };
  }) => void;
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
            <Section title={t("attendees.form.identityTitle")}>
              <Controller
                control={form.control}
                name="guestlistId"
                render={({ field, fieldState }) => {
                  const selectedName = guestlists.find(
                    (entry) => entry.id === field.value,
                  )?.name;
                  return (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="attendee-guestlist">
                        {t("attendees.fields.guestlist")}
                        <span className="ml-1 text-destructive">*</span>
                      </FieldLabel>
                      <Select
                        value={field.value || undefined}
                        disabled={submitting}
                        onValueChange={(next) => {
                          if (next === null) return;
                          field.onChange(next);
                        }}
                      >
                        <SelectTrigger
                          id="attendee-guestlist"
                          aria-invalid={fieldState.invalid}
                          className="w-full"
                        >
                          <SelectValue>
                            {selectedName ?? (
                              <span className="text-muted-foreground">
                                {t("attendees.fields.guestlistPlaceholder")}
                              </span>
                            )}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {guestlists.map((guestlist) => (
                            <SelectItem key={guestlist.id} value={guestlist.id}>
                              {guestlist.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  );
                }}
              />

              <Controller
                control={form.control}
                name="name"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="attendee-name">
                      {t("attendees.fields.name")}
                      <span className="ml-1 text-destructive">*</span>
                    </FieldLabel>
                    <Input
                      {...field}
                      id="attendee-name"
                      disabled={submitting}
                      maxLength={120}
                      aria-invalid={fieldState.invalid}
                      placeholder={t("attendees.fields.namePlaceholder")}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />

              <Controller
                control={form.control}
                name="email"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="attendee-email">
                      {t("attendees.fields.email")}
                      <span className="ml-1 text-text-3 text-xs">
                        {t("attendees.fields.optional")}
                      </span>
                    </FieldLabel>
                    <Input
                      {...field}
                      id="attendee-email"
                      type="email"
                      disabled={submitting}
                      aria-invalid={fieldState.invalid}
                      placeholder={t("attendees.fields.emailPlaceholder")}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
            </Section>

            {selectedGuestlistId.length > 0 ? (
              <Section title={t("attendees.form.customFieldsTitle")}>
                <AttendeeFieldEditor
                  fields={activeFields}
                  values={fieldValues}
                  errors={fieldErrors}
                  disabled={submitting}
                  dispatch={dispatch}
                />
              </Section>
            ) : (
              <p className="text-text-3 text-xs">
                {t("attendees.fields.selectGuestlistFirst")}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-border-1 border-t bg-surface-2 px-5 py-3">
            <Button type="button" size="sm" variant="ghost" onClick={onClose}>
              {t("attendees.form.cancel")}
            </Button>
            <Button type="submit" size="sm" disabled={submitting}>
              <SaveIcon data-icon="inline-start" aria-hidden="true" />
              {t("attendees.form.create")}
            </Button>
          </div>
        </Form>
      </SheetContent>
    </Sheet>
  );
};

const Section = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <section className="space-y-3">
    <h3 className="font-medium text-foreground text-sm">{title}</h3>
    {children}
  </section>
);
