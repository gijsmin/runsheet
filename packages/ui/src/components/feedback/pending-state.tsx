import { cn } from "../../lib/utils";
import { Spinner } from "../ui/spinner";

type PendingStateProps = {
  fullScreen?: boolean | undefined;
  className?: string | undefined;
};

/** Generic pending/loading surface for code-split routes and guarded layouts. */
export const PendingState = ({
  fullScreen = false,
  className,
}: PendingStateProps) => (
  <div
    data-route-gate="loading"
    className={cn(
      fullScreen
        ? "flex min-h-svh w-full items-center justify-center bg-background"
        : "flex w-full items-center justify-center py-16",
      className,
    )}
  >
    <Spinner className="text-muted-foreground" />
  </div>
);
