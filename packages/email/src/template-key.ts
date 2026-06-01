import { definitions } from "./definitions";
import type { TemplateKey, TemplateNamespace } from "./types";

const TEMPLATE_KEY_RE =
  /^(system|event)\.([a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)*)\.v([1-9][0-9]*)$/;

export type ParsedTemplateKey = {
  namespace: TemplateNamespace;
  name: string;
  version: number;
};

export const parseTemplateKey = (input: string): ParsedTemplateKey => {
  const match = TEMPLATE_KEY_RE.exec(input);
  if (!match) {
    throw new Error(
      `Invalid template key: "${input}". Expected "<namespace>.<name>.v<version>".`,
    );
  }
  const [, namespace, name, version] = match;
  return {
    namespace: namespace as TemplateNamespace,
    name: name as string,
    version: Number.parseInt(version as string, 10),
  };
};

export const formatTemplateKey = (parts: ParsedTemplateKey): string =>
  `${parts.namespace}.${parts.name}.v${parts.version}`;

const templateKeys = new Set<string>(Object.keys(definitions));

export const isTemplateKey = (input: string): input is TemplateKey =>
  templateKeys.has(input);

export type { TemplateNamespace };
