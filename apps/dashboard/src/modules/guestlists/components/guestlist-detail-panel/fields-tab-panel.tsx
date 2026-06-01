import type {
  CustomFieldRecord,
  GuestlistRecord,
} from "@/modules/guestlists/api/use-guestlists";
import { CustomFieldsTab } from "@/modules/guestlists/components/custom-fields-tab";

type GuestlistFieldsTabPanelProps = {
  guestlist: GuestlistRecord;
  canReadFields: boolean;
  canManageFields: boolean;
  customFieldsEnabled: boolean;
  eventArchived: boolean;
  viewOnly: boolean;
  isArchivedGuestlist: boolean;
  workspaceSlug: string;
  showArchivedFields: boolean;
  onShowArchivedFieldsChange: (checked: boolean) => void;
  onAddField: () => void;
  onEditField: (field: CustomFieldRecord) => void;
  onArchiveField: (fieldId: string) => void;
  onRestoreField: (fieldId: string) => void;
  onReorderFields: (fieldIds: string[]) => void;
};

/** Renders the custom-field management tab for the selected guestlist. */
export const GuestlistFieldsTabPanel = ({
  guestlist,
  canReadFields,
  canManageFields,
  customFieldsEnabled,
  eventArchived,
  viewOnly,
  isArchivedGuestlist,
  workspaceSlug,
  showArchivedFields,
  onShowArchivedFieldsChange,
  onAddField,
  onEditField,
  onArchiveField,
  onRestoreField,
  onReorderFields,
}: GuestlistFieldsTabPanelProps) => (
  <CustomFieldsTab
    guestlist={guestlist}
    canRead={canReadFields}
    canManage={
      canManageFields &&
      customFieldsEnabled &&
      !eventArchived &&
      !viewOnly &&
      !isArchivedGuestlist
    }
    customFieldsEnabled={customFieldsEnabled}
    workspaceSlug={workspaceSlug}
    showArchived={showArchivedFields}
    onShowArchivedChange={onShowArchivedFieldsChange}
    onAddField={onAddField}
    onEditField={onEditField}
    onArchiveField={onArchiveField}
    onRestoreField={onRestoreField}
    onReorderFields={onReorderFields}
  />
);
