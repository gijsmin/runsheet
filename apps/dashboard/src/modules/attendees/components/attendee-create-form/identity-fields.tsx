import { useTranslation } from "@runsheet/i18n";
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
import { Controller, type UseFormReturn } from "react-hook-form";
import type { GuestlistWithFields } from "@/modules/attendees/components/attendee-create-form/types";
import type { AttendeeIdentityDraft } from "@/modules/attendees/lib/attendee-form-model";

export const AttendeeCreateIdentityFields = ({
  form,
  guestlists,
  submitting,
}: {
  form: UseFormReturn<AttendeeIdentityDraft>;
  guestlists: readonly GuestlistWithFields[];
  submitting: boolean;
}) => {
  const t = useTranslation();
  return (
    <>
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
    </>
  );
};
