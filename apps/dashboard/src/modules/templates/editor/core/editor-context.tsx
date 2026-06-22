import { createContext, useContext } from "react";

/**
 * Node-view dependencies provided by the editor wrapper. Keeps Tiptap node
 * views free of i18n/registry imports — everything is injected from props.
 */
export type TemplatesEditorContextValue = {
  resolveVariableLabel: (scope: string, key: string) => string | null;
  resolveBlockLabel: (kind: string) => string;
  badges: {
    requiresRendering: string;
    placeholderOnly: string;
    imagePlaceholder: string;
    fileDownloadPlaceholder: string;
    mapLinkPlaceholder: string;
  };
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
