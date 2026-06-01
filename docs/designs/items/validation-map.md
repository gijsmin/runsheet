# Items design validation map

Maps every design PNG under `docs/designs/items/` to its Storybook coverage, Playwright route, or out-of-scope reason. The migration is not "done" until every PNG below is covered or marked out of scope with a reason.

**Storybook source**: `apps/dashboard` (run with `pnpm --filter @runsheet/dashboard storybook`).

**Story IDs** use Storybook's canonical slug form
(`dashboard-items-itemsview--list-only`, etc.). All component stories live under
`Dashboard/Items/<Component>` per the canonical sort order in
`apps/dashboard/.storybook/preview.tsx`.

**Playwright runs** are the live-app verification driven by Playwright MCP against `pnpm --filter @runsheet/dashboard dev`. The route prefix is `/$workspaceSlug/events/$eventSlug/settings/items` with optional trailing `/$itemId/$tab` segments.

**Workspace layout primitives** are covered by the reusable stories under
`UI/Layout/WorkspaceRoot` (`ListOnly`, `Split`, `SplitWithCappedDetail`, `MobileMain`,
`MobileDetail`, `MainWithTopbar`, `SideWithFooter`) and `UI/Layout/WorkspaceTopbar`
(`BreadcrumbsOnly`, `WithAction`, `WithSidebarTrigger`, `WithClose`) in
`packages/ui/src/components/layout/`. The detail-pane width is the page-owned
class on `WorkspaceSide` — Items uses
`w-full shrink-0 lg:max-w-xl xl:max-w-2xl` (capped at 576px before `xl`, 672px at
`xl` and above; split at 1280px). The pane opens with transform + opacity (see
implementation-notes §4/§8).

---

## Page-level designs

| Design reference | Coverage |
|---|---|
| `list.png` | `Dashboard/Items/ItemsView` → `ListOnly` (desktop) + Playwright `/items` at 1440 |
| `list-wide.png` | `Dashboard/Items/ItemsView` → `WideEdit` baseline at `desktopLg` + Playwright `/items` at 1920 |
| `list-ultra-wide.png` | `Dashboard/Items/ItemsView` → `UltraWideEdit` at `ultrawide` + Playwright `/items` at 2560 |
| `list-empty.png` | `Dashboard/Items/ItemsView` → `Empty` story |
| `list-empty/empty-loading.png` | `Dashboard/Items/ItemsView` → `Loading` story + `Dashboard/Items/ItemsSkeletonState` → `Default` |
| `list-tablet.png` | `Dashboard/Items/ItemsView` → `MobileList` at `tablet` viewport + Playwright `/items` at 834 |
| `list-mobile.png` | `Dashboard/Items/ItemsView` → `MobileList` + Playwright `/items` at 390 |
| `create.png` | `Dashboard/Items/ItemsView` → `Create` + Playwright `/items/new` at 1440 |
| `create-wide.png` | `Dashboard/Items/ItemsView` → `WideEdit` viewport baseline + Playwright `/items/new` at 1920 |
| `detail.png` | `Dashboard/Items/ItemsView` → `EditDetails` + Playwright `/items/$itemId` at 1440 |
| `detail-rules.png` | `Dashboard/Items/ItemsView` → `EditRules` + Playwright `/items/$itemId/rules` at 1440 |
| `detail-unsaved-changes.png` | `Dashboard/Items/ItemEditorPanel` → `UnsavedChanges` story + `Dashboard/Items/ItemActionBar` → `UnsavedChanges` |
| `detail-tablet.png` | `Dashboard/Items/ItemEditorPanel` → `MobileFullScreen` at `tablet` viewport + Playwright `/items/$itemId` at 834 |
| `detail-mobile.png` | `Dashboard/Items/ItemEditorPanel` → `MobileFullScreen` + Playwright `/items/$itemId` at 390 |
| `detail-rules-mobile.png` | `Dashboard/Items/ItemEditorPanel` → `MobileFullScreen` with `tab: "rules"` arg override + Playwright `/items/$itemId/rules` at 390 |
| `archived.png` | `Dashboard/Items/ItemsView` → `Archived` story; `Dashboard/Items/ItemEditorPanel` → `Archived` |
| `mobile-actions-sheet.png` | Out of scope — the current implementation uses `<DropdownMenu>` (consistent with the desktop pattern) instead of a bottom-sheet on mobile. `Dashboard/Items/ItemMoreActionsMenu` → `Active` / `Archived` / `Disabled` stories document the current shape. A mobile-sheet variant is a follow-up if interaction friction surfaces. |
| `components.png` | Index PNG; documented by the per-component table below. |

---

## Per-component designs (`docs/designs/items/components/`)

| Design reference | Coverage |
|---|---|
| `ItemActionBar.png` | `Dashboard/Items/ItemActionBar` → `Default`, `UnsavedChanges`, `MobileSticky`, `Archived` |
| `ItemAssignmentRulesSection.png` | `Dashboard/Items/ItemAssignmentRulesSection` → `Default`, `Disabled`, `ValidationError` |
| `ItemAvailabilitySection.png` | `Dashboard/Items/ItemAvailabilitySection` → `AllDates`, `SelectedDates` |
| `ItemCategoryBadge.png` | Out of scope — superseded by the editor header's inline category tone block (`item-editor-header.tsx`). The standalone `ItemCategoryBadge` component was removed during cleanup as dead code. |
| `ItemColorPicker.png` | Pre-existing — `Dashboard/Items/ItemColorPicker` → `Default` (verify; standalone picker story may live outside the workspace cleanup scope) |
| `ItemEditorPanel.png` | `Dashboard/Items/ItemEditorPanel` → `Create`, `EditDetails`, `EditRules`, `UnsavedChanges`, `Archived`, `Loading`, `MobileFullScreen`, `NotFound` |
| `ItemIconPicker.png` | Pre-existing — `Dashboard/Items/ItemIconPicker` → `Default` (verify; standalone picker story may live outside the workspace cleanup scope) |
| `ItemIconPreview.png` | Re-export of the existing `Dashboard/Items/ItemGlyph` story shape (verify). The PNG is a thumbnail of the icon preview UI, not a new component. |
| `ItemLimitsSection.png` | `Dashboard/Items/ItemLimitsSection` → `Unlimited`, `Total`, `PerDatePlaceholder` |
| `ItemMoreActionsMenu.png` | `Dashboard/Items/ItemMoreActionsMenu` → `Active`, `Archived`, `Disabled` |
| `ItemRow.png` | `Dashboard/Items/ItemListRow` → `Active`, `Selected`, `Archived`, `ActionsDisabled`, `LongName` |
| `ItemsEmptyState.png` | `Dashboard/Items/ItemsEmptyState` → `Empty`, `NoSearchResults`, `ReadOnly` |
| `ItemsListHeader.png` | `Dashboard/Items/ItemsListHeader` → `Default`, `ArchivedEvent`, `ViewOnly` |
| `ItemsListPanel.png` | `Dashboard/Items/ItemsListPanel` → `DefaultList`, `ActiveOnly`, `Empty`, `NoSearchResults`, `ReadOnlyActions` |
| `ItemsSearchAndTabs.png` | `Dashboard/Layout/WorkspaceListSearchAndTabs` → `Active`, `Searching`, `Archived` — the Items-specific wrapper was removed in cleanup; the list panel now renders the shared generic search/tabs inline (also visible in `Dashboard/Items/ItemsListPanel` stories). |
| `ItemsSkeletonState.png` | `Dashboard/Items/ItemsSkeletonState` → `Default` |
| `ItemStatusBadge.png` | Pre-existing — `Dashboard/Items/ItemStatusBadge` → status variants (verify; current shape comes via the item row) |
| `ItemsWorkspaceLayout.png` | `UI/Layout/WorkspaceRoot` → `Split` / `SplitWithCappedDetail` (reusable primitive), `Dashboard/Layout/WorkspaceDetailLayout` → `Split`, and `Dashboard/Items/ItemsView` → `EditDetails` (item-level composition) |
| `ItemValidationMessage.png` | `Dashboard/Items/ItemValidationMessage` → `Default`, `MultipleErrors` |
| `ItemVisibilitySection.png` | `Dashboard/Items/ItemVisibilitySection` → `AllGuestlists`, `Selected` |

---

## State designs (`docs/designs/items/states/`)

| Design reference | Coverage |
|---|---|
| `states/empty-loading.png` | `Dashboard/Items/ItemsView` → `Empty` + `Loading` stories |
| `states/interaction-states.png` | Hover/focus/active visual variants are exercised by the existing `ItemListRow` interaction story group. Detailed per-state polish is deferred unless a regression surfaces. |

---

## Design-tokens / Storybook notes (`docs/designs/items/design-tokens/`, `docs/designs/items/storybook-notes/`)

Out of scope as image references — these subfolders contain documentation notes, not visual designs that need 1:1 component coverage. The token vocabulary is documented in `packages/ui/CLAUDE.md` and `docs/designs/design-system.md`.

---

## Verification process

A design is considered "covered" when:

1. The mapped story exists at the slug listed in `Dashboard/Items/<Component>` and renders without console errors.
2. At least one variant matches the structure/spacing/hierarchy of the PNG within the design system's acceptable tolerance (see `packages/ui/CLAUDE.md` "Anti-patterns" — minor color/spacing diffs are accepted; structural drift is not).
3. For page-level designs, a Playwright run captures the equivalent route + viewport (per the implementation-notes.md MCP validation summary).

Designs marked out of scope must give a reason; "out of scope — <reason>" is acceptable but must be justified by a follow-up decision (mobile sheet vs dropdown, etc.).
