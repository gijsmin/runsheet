import { Skeleton } from "@runsheet/ui/components/ui/skeleton";
import { cn } from "@runsheet/ui/lib/utils";

const SKELETON_ROW_COUNT = 6;

/** Skeleton placeholder for the items list while data loads; mimics the item row layout. */
export const ItemsSkeletonState = ({
  className,
}: {
  className?: string | undefined;
}) => (
  <div
    aria-busy="true"
    aria-live="polite"
    className={cn("flex flex-col", className)}
  >
    {Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
      <ItemSkeletonRow key={index} />
    ))}
  </div>
);

const ItemSkeletonRow = () => (
  <div className="grid grid-cols-[16px_28px_minmax(0,1fr)_auto_28px] items-center gap-2.5 border-border-1 border-b py-2 pr-2.5 pl-1 last:border-b-0">
    <Skeleton className="size-3 rounded" />
    <Skeleton className="size-7 rounded-md" />
    <div className="flex min-w-0 flex-col gap-1.5">
      <Skeleton className="h-3 w-1/3" />
      <Skeleton className="h-2.5 w-1/2" />
    </div>
    <Skeleton className="h-[18px] w-14 rounded-full" />
    <Skeleton className="size-5 rounded" />
  </div>
);
