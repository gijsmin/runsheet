import { RefreshCwIcon } from "lucide-react";
import type * as React from "react";
import { Button } from "../../components/ui/button";
import { cn } from "../../lib/utils";
import { useOptionalDataTableInstanceContext } from "./data-table-context";

/** Inline error slot for table loading failures. */
export const ErrorState = ({
  className,
  title,
  description,
  onRetry,
  retryLabel = "Retry",
  ...props
}: Omit<React.ComponentProps<"div">, "title"> & {
  title: React.ReactNode;
  description?: React.ReactNode | ((error: unknown) => React.ReactNode);
  onRetry?: (() => void | Promise<void>) | undefined;
  retryLabel?: React.ReactNode;
}) => {
  const instance = useOptionalDataTableInstanceContext();
  if (instance && !instance.error) return null;

  const retry = onRetry ?? instance?.refetch;
  const resolvedDescription =
    typeof description === "function"
      ? description(instance?.error)
      : description;

  return (
    <div
      data-slot="data-table-error"
      className={cn(
        "flex max-w-2xl flex-col gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm",
        className,
      )}
      {...props}
    >
      <div className="font-medium text-foreground">{title}</div>
      {resolvedDescription ? (
        <div className="text-text-2">{resolvedDescription}</div>
      ) : null}
      {retry ? (
        <div>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => void retry()}
          >
            <RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
            {retryLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
};
