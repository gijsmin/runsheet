import { Card, CardContent, CardHeader } from "@runsheet/ui/components/ui/card";
import { Skeleton } from "@runsheet/ui/components/ui/skeleton";

const UsageRowSkeleton = () => (
  <div className="flex flex-col gap-2 border-b border-border-1 py-3 last:border-b-0">
    <div className="flex items-center justify-between gap-3">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-4 w-24" />
    </div>
    <Skeleton className="h-1.5 w-full" />
  </div>
);

export const BillingPageSkeleton = () => (
  <div aria-busy="true" className="flex flex-col gap-6">
    <Card>
      <CardHeader>
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-4 w-48" />
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-4 w-40" />
          </div>
          <div className="flex flex-col gap-2 md:items-end">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-44" />
          </div>
        </div>
      </CardContent>
    </Card>
    <Card>
      <CardHeader>
        <Skeleton className="h-5 w-40" />
      </CardHeader>
      <CardContent>
        <UsageRowSkeleton />
        <UsageRowSkeleton />
        <UsageRowSkeleton />
        <UsageRowSkeleton />
      </CardContent>
    </Card>
    <Card>
      <CardHeader>
        <Skeleton className="h-5 w-36" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-12 w-full" />
      </CardContent>
    </Card>
  </div>
);
