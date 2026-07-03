import { definitions } from "./definitions";
import type { TemplateKey, TemplateNamespace } from "./types";

const templateKeys = new Set<string>(Object.keys(definitions));

export const isTemplateKey = (input: string): input is TemplateKey =>
  templateKeys.has(input);

export type { TemplateNamespace };
