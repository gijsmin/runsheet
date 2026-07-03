import type {
  CreateItemInput,
  ItemRecord,
  UpdateItemInput,
} from "@/modules/items/api/use-item-mutations";
import type {
  EventDateOption,
  GuestlistOption,
  ItemDetailMode,
  ItemFilter,
  ItemTab,
} from "@/modules/items/components/types";

export type ItemsViewProps = {
  canView: boolean;
  isArchived: boolean;
  viewOnly: boolean;
  hasItems: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canArchive: boolean;
  canRestore: boolean;
  canReorder: boolean;
  allItems: readonly ItemRecord[];
  filteredItems: readonly ItemRecord[];
  activeItemId: string | null;
  detailMode: ItemDetailMode;
  tab: ItemTab;
  filter: ItemFilter;
  search: string;
  fetching: boolean;
  hasError: boolean;
  pendingDiscardOpen: boolean;
  eventDates: ReadonlyArray<EventDateOption>;
  guestlists: ReadonlyArray<GuestlistOption>;
  onSearchChange: (search: string) => void;
  onFilterChange: (filter: ItemFilter) => void;
  onSelectItem: (itemId: string) => void;
  onStartCreate: () => void;
  onArchiveItem: (itemId: string) => void;
  onRestoreItem: (itemId: string) => void;
  /** May return a promise; the hook awaits it so the optimistic reorder reverts on error. */
  onReorderItems: (itemIds: string[]) => void;
  onCancelCreate: () => void;
  onCloseEditor: () => void;
  onChangeTab: (tab: ItemTab) => void;
  onCreateItem: (input: CreateItemInput) => Promise<void>;
  onUpdateItem: (itemId: string, input: UpdateItemInput) => Promise<void>;
  onDirtyChange: (dirty: boolean) => void;
  onDiscardOpenChange: (open: boolean) => void;
  onCancelDiscard: () => void;
  onConfirmDiscard: () => void;
};
