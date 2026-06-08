import { useTranslation } from "@runsheet/i18n";
import { Field, FieldLabel } from "@runsheet/ui/components/ui/field";
import { Input } from "@runsheet/ui/components/ui/input";
import { cn } from "@runsheet/ui/lib/utils";
import type { Ref } from "react";
import { DrawerSection } from "@/components/drawer/drawer-section";

/** Small uppercase field label matching the create-pane design. */
const LABEL_CLASS =
  "text-or font-medium uppercase tracking-[0.06em] text-text-3";

/**
 * Identity block: a single required Name field and an optional Email field. No
 * first/last split and no phone (phone, when configured, is just another
 * optional custom field). `nameRef` is focused when the pane opens; Enter in
 * either field requests submit (no multiline here).
 */
export const CreatePaneIdentitySection = ({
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
    <DrawerSection title={t("attendees.create.identityTitle")}>
      <div className="space-y-3">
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
    </DrawerSection>
  );
};
