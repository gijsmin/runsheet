import type {
  TemplateDocument,
  TemplateStyleConfiguration,
  TemplateType,
} from "@runsheet/validation";
import type { ConditionSourceGroup } from "../registries/template-condition-catalog";
import type { VariableScopeGroup } from "../registries/template-variable-catalog";

/** Portable custom-field choice for attendee-details rows. */
export type AttendeeDetailsCustomFieldOption = {
  key: string;
  label: string;
};

/** Uploaded template media returned to the editor. `url` is preview-only. */
export type TemplateMediaPreview = {
  id: string;
  name?: string | null | undefined;
  mimeType?: string | null | undefined;
  sizeBytes?: number | null | undefined;
  url?: string | null | undefined;
};

/** Uploads a file and resolves to its file id + preview URL when available. */
export type TemplateUploadHandler = (
  file: File,
) => Promise<TemplateMediaPreview | undefined>;

/**
 * Config-driven editor core props. The core imports no GraphQL hooks, route
 * params, save mutations, or domain modules — the templates module composes
 * these dependencies and passes them in.
 */
export type TemplateEditorCoreProps = {
  templateType: TemplateType;
  content: TemplateDocument;
  variableCatalog: VariableScopeGroup[];
  /**
   * Resolved visibility-rule catalog (sources → fields → operators + option
   * lists), built by the templates module from event metadata. The core never
   * fetches; conditions reference items/guestlists/custom fields, never rows.
   */
  conditionCatalog: ConditionSourceGroup[];
  attendeeDetailsCustomFields: AttendeeDetailsCustomFieldOption[];
  styleConfiguration: TemplateStyleConfiguration;
  readOnly: boolean;
  uploadHandler: TemplateUploadHandler;
  /**
   * Resolves a media `fileId` to a public preview URL for authoring only;
   * returns undefined while loading or when not permitted. The core never fetches
   * — the templates module supplies this (stories inject a mock).
   */
  resolveImageUrl?: ((fileId: string) => string | undefined) | undefined;
  /** Resolves template media metadata for non-image nodes such as downloads. */
  resolveMediaFile?:
    | ((fileId: string) => TemplateMediaPreview | undefined)
    | undefined;
  /** Empty-canvas prompt (copy-as-prop; the core imports no i18n). */
  placeholder?: string | undefined;
  /**
   * Fired on every document change with a *lazy* getter for the current
   * `TemplateDocument`. The getter builds the document from the block store only
   * when called, so the editing path stays cheap — consumers invoke it on a
   * debounce (media previews) or at save, never per keystroke.
   */
  onDocChange: (getDocument: () => TemplateDocument) => void;
};
