// design-sync bundle entry for @runsheet/ui (lives in the shim package so the
// converter's --entry walk-up resolves PKG_DIR to this named package.json).
//
// @runsheet/ui is source-only (no dist, only subpath-wildcard exports), so
// there is no barrel to bundle. This re-exports every VALUE the storied
// components and their stories compose, so esbuild builds `_ds_bundle.js` with
// each name on `window.RunsheetUI.*`. The converter redirects a story's
// relative imports (e.g. `../ui/button`) to the global, so anything a story
// imports must be exported here. Keep in lockstep with ./index.d.ts and the
// story imports under packages/ui/src/**.

// data-display
export { ImagePlaceholder } from "../../packages/ui/src/components/data-display/image-placeholder";
export { PaymentCardBrandIcon } from "../../packages/ui/src/components/data-display/payment-card-brand-icon";
export { SeededAvatar } from "../../packages/ui/src/components/data-display/seeded-avatar";
export { StatusBadge } from "../../packages/ui/src/components/data-display/status-badge";
export { StatusCircle } from "../../packages/ui/src/components/data-display/status-circle";

// feedback
export { AlertMessage } from "../../packages/ui/src/components/feedback/alert-message";
export { ConfirmDialog } from "../../packages/ui/src/components/feedback/confirm-dialog";
export { EmptyStateCard } from "../../packages/ui/src/components/feedback/empty-state-card";
export { ErrorState } from "../../packages/ui/src/components/feedback/error-state";
export { PendingState } from "../../packages/ui/src/components/feedback/pending-state";

// forms
export {
  ColorPicker,
  DEFAULT_COLOR_PICKER_PALETTE,
} from "../../packages/ui/src/components/forms/colorpicker";
export { DatePicker } from "../../packages/ui/src/components/forms/datepicker";

// layout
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
export { WorkspacePaneTopbar } from "../../packages/ui/src/components/layout/workspace-topbar";
export {
  WorkspaceMain,
  WorkspacePaneBody,
  WorkspacePaneFooter,
  WorkspaceRoot,
  WorkspaceSide,
} from "../../packages/ui/src/components/layout/workspace";

// data-table (compound export + hook)
export {
  DataTable,
  useDataTable,
} from "../../packages/ui/src/data-table/index";

// shadcn primitives composed directly by the stories
export { Badge } from "../../packages/ui/src/components/ui/badge";
export { Button } from "../../packages/ui/src/components/ui/button";
export { Input } from "../../packages/ui/src/components/ui/input";
export { SidebarProvider } from "../../packages/ui/src/components/ui/sidebar";
export { Switch } from "../../packages/ui/src/components/ui/switch";
