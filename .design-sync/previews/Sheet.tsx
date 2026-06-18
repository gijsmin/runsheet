// Owned preview — Sheet is a portal side-drawer; rendered open in a sized
// position:relative container so cfg.overrides.Sheet.cardMode "single" captures
// it. Imports resolve to window.RunsheetUI via the story-imports shim.
import { Button } from "../../packages/ui/src/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "../../packages/ui/src/components/ui/sheet";

export const EditAttendee = () => (
  <div style={{ position: "relative", minHeight: 520, width: "100%" }}>
    <Sheet open>
      <SheetContent side="right">
        <SheetHeader>
          <SheetTitle>Edit attendee</SheetTitle>
          <SheetDescription>
            Update the details for this attendee. Changes are saved to their
            badge and check-in record.
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-3 px-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Name</span>
            <span className="font-medium">Mara Holloway</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Ticket type</span>
            <span className="font-medium">VIP · All access</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Status</span>
            <span className="font-medium">Approved</span>
          </div>
        </div>
        <SheetFooter>
          <Button>Save changes</Button>
          <SheetClose render={<Button variant="outline">Cancel</Button>} />
        </SheetFooter>
      </SheetContent>
    </Sheet>
  </div>
);
