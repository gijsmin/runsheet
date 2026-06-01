import { m } from "@runsheet/i18n2/messages";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@runsheet/ui/components/ui/field";
import { Input } from "@runsheet/ui/components/ui/input";
import { type FormEvent, useState } from "react";
import { EVENTS, getUtmParams, type UtmParams } from "@/lib/analytics";
import { getLocale, type Locale } from "@/lib/i18n";

type FormStatus = "idle" | "error" | "success";

/**
 * Shape of the future submission. The form is frontend-only for now — nothing is sent
 * or stored — so the success copy must not claim the address was saved.
 */
export type EarlyAccessPayload = {
  email: string;
  locale: Locale;
  utm: UtmParams;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function EarlyAccessForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<FormStatus>("idle");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = email.trim();
    if (!EMAIL_PATTERN.test(value)) {
      setStatus("error");
      return;
    }
    const payload: EarlyAccessPayload = {
      email: value,
      locale: getLocale(),
      utm: getUtmParams(),
    };
    // TODO: POST `payload` to the real early-access endpoint when it exists. Until then
    // nothing is persisted; the success message below stays honest about that.
    void payload;
    setStatus("success");
  }

  if (status === "success") {
    return (
      <AlertMessage
        role="status"
        tone="success"
        icon={
          <span
            className="mt-2 size-1.5 shrink-0 rounded-full bg-status-green"
            aria-hidden="true"
          />
        }
        className="mx-auto mt-7 max-w-md justify-center rounded-xl px-4 py-3 text-[14px] font-medium"
      >
        {m.web_early_success()}
      </AlertMessage>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto mt-7 max-w-md">
      <FieldGroup className="gap-2.5 sm:flex-row">
        <Field data-invalid={status === "error"} className="flex-1">
          <FieldLabel htmlFor="early-access-email" className="sr-only">
            {m.web_early_email_label()}
          </FieldLabel>
          <Input
            id="early-access-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            placeholder={m.web_early_email_placeholder()}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (status === "error") setStatus("idle");
            }}
            aria-invalid={status === "error"}
            aria-describedby={
              status === "error" ? "early-access-error" : undefined
            }
            className="h-12 rounded-xl border-border-3 bg-surface px-4 text-[15px] text-foreground placeholder:text-text-3 focus-visible:border-brand focus-visible:ring-brand-soft md:text-[15px]"
          />
          {status === "error" ? (
            <FieldError id="early-access-error" className="text-[13px]">
              {m.web_early_error_invalid()}
            </FieldError>
          ) : null}
        </Field>
        <Button
          type="submit"
          data-event={EVENTS.earlyAccessSubmit}
          size="lg"
          className="h-12 rounded-xl px-6 text-[15px] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_1px_2px_rgba(66,66,174,0.30)]"
        >
          {m.web_early_submit()}
        </Button>
      </FieldGroup>
    </form>
  );
}
