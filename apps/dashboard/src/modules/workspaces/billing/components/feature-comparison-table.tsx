import { useTranslation } from "@runsheet/i18n";
import { BILLING_COMPARISON_SECTIONS } from "@/modules/workspaces/billing/lib/billing-pricing-config";

export const PLAN_COLUMNS = [
  { key: "free", labelKey: "billing.plans.free.name", valueKey: "freeKey" },
  { key: "pro", labelKey: "billing.plans.pro.name", valueKey: "proKey" },
  {
    key: "scale",
    labelKey: "billing.plans.scale.name",
    valueKey: "scaleKey",
  },
  {
    key: "enterprise",
    labelKey: "billing.plans.enterprise.name",
    valueKey: "enterpriseKey",
  },
] as const;

export const FeatureComparisonTable = () => {
  const t = useTranslation();
  return (
    <div className="overflow-x-auto rounded-lg border border-border-1 bg-surface">
      <table className="w-full min-w-2xl text-sm">
        <thead className="bg-surface-2">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-text-3">
              {t("billing.comparison.planDetail")}
            </th>
            {PLAN_COLUMNS.map((column) => (
              <th
                key={column.key}
                className="px-4 py-3 text-left text-sm font-medium text-text-1"
              >
                {t(column.labelKey)}
              </th>
            ))}
          </tr>
        </thead>
        {BILLING_COMPARISON_SECTIONS.map((section) => (
          <tbody key={section.titleKey}>
            <tr className="border-t border-border-1 bg-surface-2">
              <th
                scope="rowgroup"
                colSpan={PLAN_COLUMNS.length + 1}
                className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wide text-text-3"
              >
                {t(section.titleKey)}
              </th>
            </tr>
            {section.rows.map((row) => (
              <tr key={row.labelKey} className="border-t border-border-1">
                <td className="px-4 py-2 text-text-2">{t(row.labelKey)}</td>
                {PLAN_COLUMNS.map((column) => (
                  <td key={column.key} className="px-4 py-2 text-text-1">
                    {t(row[column.valueKey])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
};
