export type PermissionDraftEditorPermission = {
  key: string;
  label: string;
  description: string;
  category: string;
};

export type LocalizedPermission = PermissionDraftEditorPermission & {
  searchText: string;
};
