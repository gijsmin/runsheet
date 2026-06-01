import { useTranslation } from "@runsheet/i18n";
import { EmptyStateCard } from "@runsheet/ui/components/feedback/empty-state-card";
import { Button } from "@runsheet/ui/components/ui/button";
import { Card, CardContent } from "@runsheet/ui/components/ui/card";
import { Link } from "@tanstack/react-router";
import type { AppError } from "@/lib/app-error";
import type { InvoiceRecord } from "@/modules/workspaces/billing/api/use-workspace-billing-invoices";
import { InvoiceList } from "@/modules/workspaces/billing/components/invoice-list";

type PlanKey = "FREE" | "PRO" | "SCALE" | "ENTERPRISE";

type Props = {
  planKey: PlanKey;
  workspaceSlug: string;
  canViewInvoices: boolean;
  invoices: InvoiceRecord[];
  fetching: boolean;
  hasNextPage: boolean;
  error: AppError | null;
  onLoadMore: () => void;
  onRetry: () => void;
};

export const PaymentAndInvoicesSection = ({
  planKey,
  workspaceSlug,
  canViewInvoices,
  invoices,
  fetching,
  hasNextPage,
  error,
  onLoadMore,
  onRetry,
}: Props) => {
  const t = useTranslation();
  const isFreeWithoutHistory =
    planKey === "FREE" && !fetching && invoices.length === 0;
  const subtitle = isFreeWithoutHistory
    ? t("billing.paymentInvoices.subtitleFree")
    : t("billing.paymentInvoices.subtitlePaid");

  return (
    <section
      className="flex flex-col gap-4"
      aria-labelledby="billing-payment-invoices-heading"
    >
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h2
          id="billing-payment-invoices-heading"
          className="text-sm font-medium text-foreground"
        >
          {t("billing.paymentInvoices.title")}
        </h2>
        <p className="text-xs text-text-3">{subtitle}</p>
      </div>

      <Card>
        <CardContent className="p-0">
          {isFreeWithoutHistory ? (
            <EmptyStateCard
              variant="plain"
              size="compact"
              className="rounded-none"
              title={t("billing.paymentInvoices.emptyTitle")}
              description={t("billing.paymentInvoices.emptyBody")}
              actions={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  nativeButton={false}
                  render={
                    <Link
                      to="/$workspaceSlug/settings/billing/plans"
                      params={{ workspaceSlug }}
                    >
                      {t("billing.paymentInvoices.viewPlans")}
                    </Link>
                  }
                />
              }
            />
          ) : canViewInvoices ? (
            <InvoiceList
              invoices={invoices}
              fetching={fetching}
              hasNextPage={hasNextPage}
              error={error}
              onLoadMore={onLoadMore}
              onRetry={onRetry}
            />
          ) : (
            <EmptyStateCard
              variant="plain"
              size="compact"
              className="rounded-none"
              title={t("billing.invoices.emptyHelper")}
            />
          )}
        </CardContent>
      </Card>
    </section>
  );
};
