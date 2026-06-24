import type {
  TemplateDocument,
  TemplateStyleConfiguration,
  TemplateType,
} from "@runsheet/validation";
import type { BlockPresentation } from "../registries/template-block-registry";
import type { ConditionSourceGroup } from "../registries/template-condition-catalog";
import type { VariableScopeGroup } from "../registries/template-variable-catalog";

/** A selected top-level block, surfaced to the contextual block UI. */
export type SelectedBlock = {
  kind: string;
  pos: number;
  attrs: Record<string, unknown>;
  /**
   * How the block became selected: `node` is an explicit ProseMirror
   * NodeSelection (clicking an atom block); `text` is a cursor/range inside the
   * block's editable content. The contextual popover only opens for `text` on
   * blocks that opt in (callout) — never for plain paragraph/heading typing.
   */
  selectionType: "node" | "text";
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
  /**
   * Resolved visibility-rule catalog (sources → fields → operators + option
   * lists), built by the templates module from event metadata. The core never
   * fetches; conditions reference items/guestlists/custom fields, never rows.
   */
  conditionCatalog: ConditionSourceGroup[];
  styleConfiguration: TemplateStyleConfiguration;
  readOnly: boolean;
  uploadHandler: TemplateUploadHandler;
  /**
   * Resolves a media `fileId` to a short-lived, signed preview URL for authoring
   * only; returns undefined while loading or when not permitted. The core never
   * fetches — the templates module supplies this (stories inject a mock).
   */
  resolveImageUrl?: ((fileId: string) => string | undefined) | undefined;
  /** Empty-canvas prompt (copy-as-prop; the core imports no i18n). */
  placeholder?: string | undefined;
  /**
   * Fired on every document change with a *lazy* getter for the current document.
   * The getter performs the Tiptap→TemplateDocument narrow only when called, so
   * the editing path stays cheap — consumers invoke it on a debounce (media
   * previews) or at save, never per keystroke.
   */
  onDocChange: (getDocument: () => TemplateDocument) => void;
  onSelectionChange?: ((selection: SelectedBlock | null) => void) | undefined;
  /** Open the full block configuration surface (Dialog on desktop / Sheet on mobile). */
  onConfigureBlock?: (() => void) | undefined;
};
