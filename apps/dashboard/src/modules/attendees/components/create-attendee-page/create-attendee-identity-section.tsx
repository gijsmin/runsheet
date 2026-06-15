import { useTranslation } from "@runsheet/i18n";
import { Field, FieldLabel } from "@runsheet/ui/components/ui/field";
import { Input } from "@runsheet/ui/components/ui/input";
import { cn } from "@runsheet/ui/lib/utils";
import type { Ref } from "react";
import {
  BlockHeader,
  Surface,
} from "@/modules/attendees/components/attendee-detail-page/attendee-detail-page-blocks";

const LABEL_CLASS =
  "text-or font-medium uppercase tracking-[0.06em] text-text-3";

/** Required Name + optional Email, side by side. Enter requests submit. */
export const CreateAttendeeIdentitySection = ({
  name,
  email,
  nameError,
  emailError,
  disabled,
  nameRef,
  onNameChange,
  onEmailChange,
  onEnterSubmit,
}: {
  name: string;
  email: string;
  nameError: string | undefined;
  emailError: string | undefined;
  disabled: boolean;
  nameRef: Ref<HTMLInputElement>;
  onNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onEnterSubmit: () => void;
}) => {
  const t = useTranslation();

  const submitOnEnter = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      onEnterSubmit();
    }
  };

  return (
    <section className="w-full min-w-0">
      <BlockHeader title={t("attendees.create.identityTitle")} />
      <Surface>
        <div className="grid grid-cols-1 gap-x-6 gap-y-3 p-3.5 sm:grid-cols-2">
          <Field data-invalid={nameError !== undefined}>
            <FieldLabel htmlFor="create-attendee-name" className={LABEL_CLASS}>
              {t("attendees.fields.name")}
              <span className="ml-1 text-destructive">*</span>
            </FieldLabel>
            <Input
              id="create-attendee-name"
              ref={nameRef}
              value={name}
              disabled={disabled}
              maxLength={120}
              aria-invalid={nameError !== undefined}
              placeholder={t("attendees.fields.namePlaceholder")}
              onChange={(event) => onNameChange(event.target.value)}
              onKeyDown={submitOnEnter}
            />
            {nameError ? (
              <p className="text-destructive text-xs">{nameError}</p>
            ) : null}
          </Field>

          <Field data-invalid={emailError !== undefined}>
            <FieldLabel
              htmlFor="create-attendee-email"
              className={cn(LABEL_CLASS, "flex items-center gap-1")}
            >
              {t("attendees.fields.email")}
              <span className="text-text-4 normal-case tracking-normal">
                {t("attendees.fields.optional")}
              </span>
            </FieldLabel>
            <Input
              id="create-attendee-email"
              type="email"
              value={email}
              disabled={disabled}
              aria-invalid={emailError !== undefined}
              placeholder={t("attendees.fields.emailPlaceholder")}
              onChange={(event) => onEmailChange(event.target.value)}
              onKeyDown={submitOnEnter}
            />
            {emailError ? (
              <p className="text-destructive text-xs">{emailError}</p>
            ) : null}
          </Field>
        </div>
      </Surface>
    </section>
  );
};
