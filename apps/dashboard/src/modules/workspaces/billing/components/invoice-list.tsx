import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { EmptyStateCard } from "@runsheet/ui/components/feedback/empty-state-card";
import { Button } from "@runsheet/ui/components/ui/button";
import { Skeleton } from "@runsheet/ui/components/ui/skeleton";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import type { AppError } from "@/lib/app-error";
import type { InvoiceRecord } from "@/modules/workspaces/billing/api/use-workspace-billing-invoices";
import { InvoiceRow } from "@/modules/workspaces/billing/components/invoice-row";

type Props = {
  invoices: InvoiceRecord[];
  fetching: boolean;
  hasNextPage: boolean;
  error: AppError | null;
  onLoadMore: () => void;
  onRetry: () => void;
};

export const InvoiceList = ({
  invoices,
  fetching,
  hasNextPage,
  error,
  onLoadMore,
  onRetry,
}: Props) => {
  const t = useTranslation();

  if (error && invoices.length === 0) {
    return (
      <div className="px-5 py-4">
        <AlertMessage tone="error" title={t("billing.invoices.loadFailed")}>
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={onRetry}
            className="px-0"
          >
            {t("billing.actions.tryAgain")}
          </Button>
        </AlertMessage>
      </div>
    );
  }

  if (!fetching && invoices.length === 0) {
    return (
      <EmptyStateCard
        variant="muted"
        size="compact"
        className="flex-none border-border-1"
        title={t("billing.invoices.empty")}
        description={t("billing.invoices.emptyHelper")}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col">
        {invoices.map((invoice) => (
          <InvoiceRow key={invoice.id} invoice={invoice} />
        ))}
        {fetching && invoices.length === 0
          ? ["s1", "s2", "s3"].map((skeletonKey) => (
              <li
                key={skeletonKey}
                className="flex px-5 py-4 items-center justify-between gap-3 border-b border-border-1 py-3 last:border-b-0"
              >
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-16" />
              </li>
            ))
          : null}
      </ul>
      {hasNextPage ? (
        <div className="px-5 py-4 flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onLoadMore}
            disabled={fetching}
          >
            {fetching ? <Spinner data-icon="inline-start" /> : null}
            {t("billing.actions.loadMore")}
          </Button>
        </div>
      ) : null}
    </div>
  );
};
