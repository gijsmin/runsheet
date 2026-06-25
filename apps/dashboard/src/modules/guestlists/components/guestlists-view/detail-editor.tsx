import type { BriefingTemplateOption } from "@/modules/guestlists/api/use-briefing-templates-query";
import type {
  CreateGuestlistInput,
  CustomFieldRecord,
  UpdateGuestlistInput,
} from "@/modules/guestlists/api/use-guestlists";
import { GuestlistDetailPanel } from "@/modules/guestlists/components/guestlist-detail-panel";
import type { GuestlistDetailMode } from "@/modules/guestlists/components/types";
import type { GuestlistEditorTab } from "@/modules/guestlists/lib/guestlist-route-state";

export const GuestlistsDetailEditor = ({
  canArchive,
  canCreate,
  canManageFields,
  canReadFields,
  canRestore,
  canUpdate,
  customFieldsEnabled,
  detailMode,
  isArchived,
  tab,
  viewOnly,
  workspaceSlug,
  briefingTemplates = [],
  onArchiveField,
  onArchiveGuestlist,
  onCancelCreate,
  onChangeTab,
  onCloseEditor,
  onCreateGuestlist,
  onDirtyChange,
  onOpenFieldCreateDrawer,
  onOpenFieldEditDrawer,
  onReorderFields,
  onRestoreField,
  onRestoreGuestlist,
  onStartCreate,
  onUpdateGuestlist,
}: {
  canArchive: boolean;
  canCreate: boolean;
  canManageFields: boolean;
  canReadFields: boolean;
  canRestore: boolean;
  canUpdate: boolean;
  customFieldsEnabled: boolean;
  detailMode: GuestlistDetailMode;
  isArchived: boolean;
  tab: GuestlistEditorTab;
  viewOnly: boolean;
  workspaceSlug: string;
  briefingTemplates?: readonly BriefingTemplateOption[];
  onArchiveField: (fieldId: string) => void;
  onArchiveGuestlist: (guestlistId: string) => void;
  onCancelCreate: () => void;
  onChangeTab: (tab: GuestlistEditorTab) => void;
  onCloseEditor: () => void;
  onCreateGuestlist: (input: CreateGuestlistInput) => Promise<void>;
  onDirtyChange: (dirty: boolean) => void;
  onOpenFieldCreateDrawer: () => void;
  onOpenFieldEditDrawer: (field: CustomFieldRecord) => void;
  onReorderFields: (fieldIds: string[]) => void;
  onRestoreField: (fieldId: string) => void;
  onRestoreGuestlist: (guestlistId: string) => void;
  onStartCreate: () => void;
  onUpdateGuestlist: (
    guestlistId: string,
    input: UpdateGuestlistInput,
  ) => Promise<void>;
}) => (
  <GuestlistDetailPanel
    mode={detailMode}
    tab={tab}
    workspaceSlug={workspaceSlug}
    briefingTemplates={briefingTemplates}
    canCreate={canCreate}
    canUpdate={canUpdate}
    canArchive={canArchive}
    canRestore={canRestore}
    canReadFields={canReadFields}
    canManageFields={canManageFields}
    customFieldsEnabled={customFieldsEnabled}
    eventArchived={isArchived}
    viewOnly={viewOnly}
    onStartCreate={onStartCreate}
    onCancelCreate={onCancelCreate}
    onCloseEditor={onCloseEditor}
    onChangeTab={onChangeTab}
    onCreate={onCreateGuestlist}
    onUpdate={onUpdateGuestlist}
    onArchive={async (guestlistId) => onArchiveGuestlist(guestlistId)}
    onRestore={async (guestlistId) => onRestoreGuestlist(guestlistId)}
    onDirtyChange={onDirtyChange}
    onAddField={onOpenFieldCreateDrawer}
    onEditField={onOpenFieldEditDrawer}
    onArchiveField={onArchiveField}
    onRestoreField={onRestoreField}
    onReorderFields={onReorderFields}
  />
);
