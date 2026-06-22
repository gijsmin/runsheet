import type {
  TemplateDocument,
  TemplateStyleConfiguration,
  TemplateType,
} from "@runsheet/validation";
import type { BlockPresentation } from "../registries/template-block-registry";
import type { VariableScopeGroup } from "../registries/template-variable-catalog";

/** A selected top-level block, surfaced to the properties inspector. */
export type SelectedBlock = {
  kind: string;
  pos: number;
  attrs: Record<string, unknown>;
};

/** Uploads a file and resolves to its `fileId` (or undefined on failure). */
export type TemplateUploadHandler = (file: File) => Promise<string | undefined>;

/**
 * Config-driven editor core props. The core imports no GraphQL hooks, route
 * params, save mutations, or domain modules — the templates module composes
 * these dependencies and passes them in.
 */
export type TemplateEditorCoreProps = {
  templateType: TemplateType;
  content: TemplateDocument;
  variableCatalog: VariableScopeGroup[];
  blockRegistry: BlockPresentation[];
  styleConfiguration: TemplateStyleConfiguration;
  readOnly: boolean;
  uploadHandler: TemplateUploadHandler;
  onChange: (document: TemplateDocument) => void;
  onSelectionChange?: ((selection: SelectedBlock | null) => void) | undefined;
};
