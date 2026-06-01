import type { Locale } from "@runsheet/i18n";
import type { ReactElement } from "react";
import type { EmailInput, TemplateInput } from "./schemas";

export type TemplateNamespace = "system" | "event";

export type TemplateCriticality = "critical" | "best_effort";

export type TemplateKey = EmailInput["templateKey"];

export type TemplateDefinition<K extends TemplateKey> = {
  templateKey: K;
  version: number;
  buildSubject: (input: TemplateInput<K>) => string;
  criticality: TemplateCriticality;
  bodyRetentionMs: number;
  containsTokenUrl?: boolean;
};

export type TemplateEntry<K extends TemplateKey = TemplateKey> =
  TemplateDefinition<K> & {
    component: (input: TemplateInput<K>) => ReactElement;
  };

export type RenderedEmail = {
  subject: string;
  html: string;
  text: string;
  version: number;
  bodyRetentionMs: number;
  criticality: TemplateCriticality;
  locale: Locale;
};

export type { EmailInput, TemplateInput } from "./schemas";
