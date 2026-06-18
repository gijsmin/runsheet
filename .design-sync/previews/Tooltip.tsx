// Owned preview — open tooltip portals out of the grid card; rendered open in a
// sized container so cfg.overrides.Tooltip.cardMode "single" captures it.
// Imports resolve to window.RunsheetUI via the story-imports shim.
import { Button } from "../../packages/ui/src/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../../packages/ui/src/components/ui/tooltip";

export const Default = () => (
  <div
    style={{
      position: "relative",
      minHeight: 160,
      width: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    <TooltipProvider>
      <Tooltip defaultOpen>
        <TooltipTrigger
          render={<Button variant="outline">Resend invite</Button>}
        />
        <TooltipContent>Sends a fresh invitation email</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  </div>
);
