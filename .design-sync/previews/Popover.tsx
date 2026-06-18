// Owned preview — open popover portals out of the grid card; rendered open in a
// sized container so cfg.overrides.Popover.cardMode "single" captures it.
// Imports resolve to window.RunsheetUI via the story-imports shim.
import { Button } from "../../packages/ui/src/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "../../packages/ui/src/components/ui/popover";

export const Default = () => (
  <div
    style={{
      position: "relative",
      minHeight: 260,
      width: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    <Popover defaultOpen>
      <PopoverTrigger
        render={<Button variant="outline">Event details</Button>}
      />
      <PopoverContent>
        <PopoverHeader>
          <PopoverTitle>Spring Product Launch</PopoverTitle>
          <PopoverDescription>
            Thursday, March 12 · 6:00 PM at the Riverside Pavilion.
          </PopoverDescription>
        </PopoverHeader>
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm">
            View runsheet
          </Button>
          <Button size="sm">Edit</Button>
        </div>
      </PopoverContent>
    </Popover>
  </div>
);
