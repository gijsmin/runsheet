// design-sync bundle entry for @runsheet/ui (lives in the shim package so the
// converter's --entry walk-up resolves PKG_DIR to this named package.json).
//
// @runsheet/ui is source-only (no dist, only subpath-wildcard exports), so
// there is no barrel to bundle. This re-exports every VALUE the storied
// components and their stories compose, so esbuild builds `_ds_bundle.js` with
// each name on `window.RunsheetUI.*`. The converter redirects a story's
// relative imports (e.g. `../ui/button`) to the global, so anything a story
// imports must be exported here. Keep in lockstep with ./index.d.ts.

// ── higher-level components (data-display / feedback / forms / layout) ──
export { ImagePlaceholder } from "../../packages/ui/src/components/data-display/image-placeholder";
export { PaymentCardBrandIcon } from "../../packages/ui/src/components/data-display/payment-card-brand-icon";
export { SeededAvatar } from "../../packages/ui/src/components/data-display/seeded-avatar";
export { StatusBadge } from "../../packages/ui/src/components/data-display/status-badge";
export { StatusCircle } from "../../packages/ui/src/components/data-display/status-circle";
export { Stepper } from "../../packages/ui/src/components/data-display/stepper";
export { TabCountBadge } from "../../packages/ui/src/components/data-display/tab-count-badge";
export { TabNav } from "../../packages/ui/src/components/data-display/tab-nav";
export { AlertMessage } from "../../packages/ui/src/components/feedback/alert-message";
export { ConfirmDialog } from "../../packages/ui/src/components/feedback/confirm-dialog";
export { EmptyStateCard } from "../../packages/ui/src/components/feedback/empty-state-card";
export { ErrorState } from "../../packages/ui/src/components/feedback/error-state";
export { PendingState } from "../../packages/ui/src/components/feedback/pending-state";
export {
  ColorPicker,
  DEFAULT_COLOR_PICKER_PALETTE,
} from "../../packages/ui/src/components/forms/colorpicker";
export { DatePicker } from "../../packages/ui/src/components/forms/datepicker";
export { InlineEditableSelect } from "../../packages/ui/src/components/forms/inline-editable-select";
export { InlineEditableText } from "../../packages/ui/src/components/forms/inline-editable-text";
export { InlineEditableValue } from "../../packages/ui/src/components/forms/inline-editable-value";
export { QuantityStepper } from "../../packages/ui/src/components/forms/quantity-stepper";
export { SegmentedControl } from "../../packages/ui/src/components/forms/segmented-control";
export { ToggleChip } from "../../packages/ui/src/components/forms/toggle-chip";
export { AppShell } from "../../packages/ui/src/components/layout/app-shell";
export {
  AuthCard,
  AuthLayout,
  BrandMark,
} from "../../packages/ui/src/components/layout/auth-layout";
export {
  DragHandle,
  ReorderableItem,
  ReorderableList,
} from "../../packages/ui/src/components/layout/reorderable-list";
export {
  SettingsInlineStatus,
  SettingsPanel,
  SettingsPanelDescription,
  SettingsPanelGroup,
  SettingsPanelHeader,
  SettingsPanelRow,
  SettingsPanelRowContent,
  SettingsPanelRowControl,
  SettingsPanelRowDescription,
  SettingsPanelRowLabel,
  SettingsPanelTitle,
} from "../../packages/ui/src/components/layout/settings-panel";
export {
  SummaryDivider,
  SummaryPanel,
  SummaryRow,
  SummaryTotal,
} from "../../packages/ui/src/components/layout/summary-panel";
export {
  WorkspaceMain,
  WorkspacePaneBody,
  WorkspacePaneFooter,
  WorkspaceRoot,
  WorkspaceSide,
} from "../../packages/ui/src/components/layout/workspace";
export { WorkspacePaneTopbar } from "../../packages/ui/src/components/layout/workspace-topbar";
// ── shadcn primitives (the whole components/ui layer) ──
// export * per module so every primitive + its sub-parts land on the global,
// covering both the storied set and any sibling primitive a story composes.
export * from "../../packages/ui/src/components/ui/accordion";
export * from "../../packages/ui/src/components/ui/avatar";
export * from "../../packages/ui/src/components/ui/badge";
export * from "../../packages/ui/src/components/ui/breadcrumb";
export * from "../../packages/ui/src/components/ui/button";
export * from "../../packages/ui/src/components/ui/calendar";
export * from "../../packages/ui/src/components/ui/card";
export * from "../../packages/ui/src/components/ui/checkbox";
export * from "../../packages/ui/src/components/ui/combobox";
export * from "../../packages/ui/src/components/ui/dialog";
export * from "../../packages/ui/src/components/ui/dropdown-menu";
export * from "../../packages/ui/src/components/ui/empty";
export * from "../../packages/ui/src/components/ui/field";
export * from "../../packages/ui/src/components/ui/input";
export * from "../../packages/ui/src/components/ui/input-group";
export * from "../../packages/ui/src/components/ui/kbd";
export * from "../../packages/ui/src/components/ui/label";
export * from "../../packages/ui/src/components/ui/popover";
export * from "../../packages/ui/src/components/ui/progress";
export * from "../../packages/ui/src/components/ui/select";
export * from "../../packages/ui/src/components/ui/separator";
export * from "../../packages/ui/src/components/ui/sheet";
export * from "../../packages/ui/src/components/ui/sidebar";
export * from "../../packages/ui/src/components/ui/skeleton";
export * from "../../packages/ui/src/components/ui/spinner";
export * from "../../packages/ui/src/components/ui/switch";
export * from "../../packages/ui/src/components/ui/table";
export * from "../../packages/ui/src/components/ui/tabs";
export * from "../../packages/ui/src/components/ui/textarea";
export * from "../../packages/ui/src/components/ui/tooltip";
// data-table (compound export + hook)
export {
  DataTable,
  useDataTable,
} from "../../packages/ui/src/data-table/index";
