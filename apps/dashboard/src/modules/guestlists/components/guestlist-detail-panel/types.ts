import type { BriefingTemplateOption } from "@/modules/guestlists/api/use-briefing-templates-query";
import type {
  CreateGuestlistInput,
  CustomFieldRecord,
  UpdateGuestlistInput,
} from "@/modules/guestlists/api/use-guestlists";
import type { GuestlistDetailMode } from "@/modules/guestlists/components/types";
import type { GuestlistEditorTab } from "@/modules/guestlists/lib/guestlist-route-state";

export type GuestlistDetailPanelProps = {
  mode: GuestlistDetailMode;
  tab: GuestlistEditorTab;
  workspaceSlug: string;
  briefingTemplates?: readonly BriefingTemplateOption[];
  canCreate: boolean;
  canUpdate: boolean;
  canArchive: boolean;
  canRestore: boolean;
  canReadFields: boolean;
  canManageFields: boolean;
  customFieldsEnabled: boolean;
  eventArchived: boolean;
  viewOnly: boolean;
  onStartCreate: () => void;
  onCancelCreate: () => void;
  onCloseEditor: () => void;
  onChangeTab: (tab: GuestlistEditorTab) => void;
  onCreate: (input: CreateGuestlistInput) => Promise<void>;
  onUpdate: (guestlistId: string, input: UpdateGuestlistInput) => Promise<void>;
  onArchive: (guestlistId: string) => Promise<void>;
  onRestore: (guestlistId: string) => Promise<void>;
  onDirtyChange: (dirty: boolean) => void;
  onAddField: () => void;
  onEditField: (field: CustomFieldRecord) => void;
  onArchiveField: (fieldId: string) => void;
  onRestoreField: (fieldId: string) => void;
  onReorderFields: (fieldIds: string[]) => void;
};
