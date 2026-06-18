// Owned preview — Dialog renders its open content into a portal, so the grid
// card shows only the trigger. Here we mount the open dialog in a sized
// position:relative container; with cfg.overrides.Dialog.cardMode "single"
// (fixed-containing-block wrapper) the modal fills the card. Imports resolve to
// window.RunsheetUI via the story-imports shim. Graded on its own render — the
// open portal can't be compared against the storybook reference (see NOTES.md).
import { Button } from "../../packages/ui/src/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../packages/ui/src/components/ui/dialog";

export const Default = () => (
  <div
    style={{
      position: "relative",
      minHeight: 420,
      width: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    <Dialog open>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename event</DialogTitle>
          <DialogDescription>
            Update the name attendees see on their invitations and badges.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline">Cancel</Button>} />
          <Button>Save changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
);
