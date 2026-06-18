// Owned preview for ConfirmDialog — overrides the generated one.
//
// ConfirmDialog renders an open base-ui Dialog into a portal (position:fixed),
// so its single-mode card collapsed to 0px height (nothing in normal flow).
// Here we mount it inside a sized, position:relative container: combined with
// cfg.overrides.ConfirmDialog.cardMode "single" (whose wrapper is a fixed-
// containing block), the fixed overlay + centered dialog fill the card and the
// screenshot has real height. Imports resolve to window.RunsheetUI via the
// story-imports shim. The compare oracle still can't verify the open dialog on
// the storybook side (portal → empty #storybook-root → sb-error), so this card
// is graded on its own render (see NOTES.md).
// Relative path resolves to the real source file, which cfg.storyImports.shim
// then redirects to window.RunsheetUI (a bare "@runsheet/ui/..." specifier
// can't be resolved by esbuild in this context).
import { ConfirmDialog } from "../../packages/ui/src/components/feedback/confirm-dialog";

export const Default = () => (
  <div
    style={{
      position: "relative",
      minHeight: 440,
      width: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    <ConfirmDialog
      open
      title="Delete workspace"
      description="This action cannot be undone. All data in this workspace will be permanently removed."
      confirmLabel="Delete"
      cancelLabel="Cancel"
      tone="destructive"
      onConfirm={() => {}}
      onOpenChange={() => {}}
    />
  </div>
);
