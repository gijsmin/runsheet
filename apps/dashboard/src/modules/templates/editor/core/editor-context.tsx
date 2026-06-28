import { createContext, useContext } from "react";

/**
 * Node-view dependencies provided by the editor wrapper. Keeps Tiptap node
 * views free of i18n/registry imports — everything is injected from props.
 */
export type TemplatesEditorContextValue = {
  resolveVariableLabel: (scope: string, key: string) => string | null;
  /** Authoring-only preview URL for an image `fileId` (undefined while loading). */
  resolveImageUrl: (fileId: string) => string | undefined;
  resolveBlockLabel: (kind: string) => string;
  /** Human label for an attendee-table column key (e.g. "name" → "Name"). */
  resolveColumnLabel: (column: string) => string;
  /**
   * One-line summary of a visibility rule's conditions ("Always shown" when
   * empty), resolved against the condition catalog and joined by the rule's
   * logic.
   */
  resolveConditionSummary: (conditions: unknown[], logic: unknown) => string;
  /** The event's guestlists, for the conditional block's "Shown to" quick picker. */
  audienceGuestlists: ReadonlyArray<{ id: string; name: string }>;
  badges: {
    requiresRendering: string;
    placeholderOnly: string;
    attendeeTableSummary: string;
    resolvesAtRenderTime: string;
    guestlistSource: string;
    sampleData: string;
    previewOnly: string;
    configure: string;
    imagePlaceholder: string;
    fileDownloadPlaceholder: string;
    mapLinkPlaceholder: string;
    shownTo: string;
    shownToEveryone: string;
    shownToCustom: string;
    editDetailedVisibility: string;
  };
  /** "{shown} of {total} rows" for the in-canvas sample preview. */
  formatRowsCount: (shown: number, total: number) => string;
  /** "+{count} more rows resolve when an attendee opens the page". */
  formatMoreRows: (count: number) => string;
  /** Open the selected-block tab of the properties panel (in-canvas "Configure"). */
  onConfigureBlock: () => void;
  readOnly: boolean;
};

const TemplatesEditorContext =
  createContext<TemplatesEditorContextValue | null>(null);

export const TemplatesEditorProvider = TemplatesEditorContext.Provider;

export const useTemplatesEditorContext = (): TemplatesEditorContextValue => {
  const value = useContext(TemplatesEditorContext);
  if (!value) {
    throw new Error(
      "useTemplatesEditorContext must be used within a TemplatesEditorProvider",
    );
  }
  return value;
};
