import { DEFAULT_LOCALE, type Locale } from "@runsheet/i18n";
import { createElement } from "react";
import { render } from "react-email";
import {
  type EmailFooterLinks,
  EmailFooterLinksProvider,
} from "./layout/footer-context";
import { registry } from "./registry";
import {
  type EmailInput,
  emailInputSchema,
  type TemplateInput,
} from "./schemas";
import type { RenderedEmail, TemplateKey } from "./types";

export class EmailRenderError extends Error {
  readonly code: "UNKNOWN_TEMPLATE" | "INVALID_INPUT";
  constructor(
    code: "UNKNOWN_TEMPLATE" | "INVALID_INPUT",
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = "EmailRenderError";
    this.code = code;
  }
}

export type EmailRenderOptions = {
  footerLinks?: EmailFooterLinks;
};

const withDefaultLocale = <K extends TemplateKey>(
  _templateKey: K,
  payload: Omit<EmailInput, "templateKey">,
): TemplateInput<K> => {
  const { locale, ...rest } = payload as { locale?: Locale } & Record<
    string,
    unknown
  >;
  return {
    ...(rest as object),
    locale: locale ?? DEFAULT_LOCALE,
  } as TemplateInput<K>;
};

/**
 * Render a transactional email. `input` is the discriminated-union shape from
 * `emailInputSchema`; the `templateKey` literal picks the matching component
 * and definition. Missing `locale` defaults to `DEFAULT_LOCALE`. Throws
 * `EmailRenderError("INVALID_INPUT")` on schema failure and
 * `EmailRenderError("UNKNOWN_TEMPLATE")` on missing registry entry.
 */
export const renderEmail = async (
  input: EmailInput,
  options: EmailRenderOptions = {},
): Promise<RenderedEmail> => {
  const parsed = emailInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new EmailRenderError(
      "INVALID_INPUT",
      `Invalid email input for template "${(input as { templateKey?: string }).templateKey ?? "<unknown>"}": ${parsed.error.message}`,
      { cause: parsed.error },
    );
  }
  const validated = parsed.data;
  const entry = registry[validated.templateKey];
  if (!entry) {
    throw new EmailRenderError(
      "UNKNOWN_TEMPLATE",
      `No template registered for key "${validated.templateKey}"`,
    );
  }
  const { templateKey, ...rest } = validated;
  const payload = withDefaultLocale(templateKey, rest);
  // biome-ignore lint/suspicious/noExplicitAny: union narrowing on entry vs payload requires assertion
  const subject = entry.buildSubject(payload as any);
  const element = createElement(
    EmailFooterLinksProvider,
    { value: options.footerLinks ?? {} },
    // biome-ignore lint/suspicious/noExplicitAny: same union narrowing
    entry.component(payload as any),
  );
  const [html, text] = await Promise.all([
    render(element, { pretty: false }),
    render(element, { plainText: true }),
  ]);
  return {
    subject,
    html,
    text,
    version: entry.version,
    bodyRetentionMs: entry.bodyRetentionMs,
    criticality: entry.criticality,
    locale: payload.locale,
  };
};
