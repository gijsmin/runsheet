import { useTranslation } from "@runsheet/i18n";
import { CheckIcon } from "lucide-react";
import type { PlanCardViewModel } from "@/modules/workspaces/billing/lib/plan-card-view-model";

export const PlanCardFeatureList = ({
  viewModel,
}: {
  viewModel: PlanCardViewModel;
}) => {
  const t = useTranslation();
  return (
    <ul className="flex flex-col gap-2 text-sm text-text-2">
      {viewModel.bulletLabels.map((bulletLabel) => (
        <li key={bulletLabel} className="flex items-start gap-2">
          <CheckIcon
            aria-hidden="true"
            className="mt-0.5 size-3.5 shrink-0 text-status-green-fg"
          />
          <span>{bulletLabel}</span>
        </li>
      ))}
      {viewModel.extraBulletCount > 0 ? (
        <li className="flex items-start gap-2 text-text-3 md:hidden">
          <span aria-hidden="true" className="shrink-0">
            +
          </span>
          <span>
            {t("billing.plans.moreFeatures", {
              count: viewModel.extraBulletCount,
            })}
          </span>
        </li>
      ) : null}
    </ul>
  );
};
