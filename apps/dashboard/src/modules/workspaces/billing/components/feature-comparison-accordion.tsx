import { useTranslation } from "@runsheet/i18n";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@runsheet/ui/components/ui/accordion";
import { BILLING_COMPARISON_SECTIONS } from "@/modules/workspaces/billing/lib/billing-pricing-config";

const PLAN_COLUMNS = [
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

const DEFAULT_OPEN_SECTIONS = ["billing.comparison.sections.limits"];

export const FeatureComparisonAccordion = () => {
  const t = useTranslation();
  return (
    <Accordion
      className="rounded-lg border border-border-1 bg-surface"
      defaultValue={DEFAULT_OPEN_SECTIONS}
    >
      {BILLING_COMPARISON_SECTIONS.map((section) => (
        <AccordionItem key={section.titleKey} value={section.titleKey}>
          <AccordionTrigger className="px-4 py-4 text-base **:data-[slot=accordion-trigger-icon]:ml-0">
            <span>{t(section.titleKey)}</span>
            <span className="ml-auto mr-3 text-sm font-normal text-text-3">
              {t(
                section.rows.length === 1
                  ? "billing.comparison.rowCountOne"
                  : "billing.comparison.rowCount",
                { count: section.rows.length },
              )}
            </span>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-5">
            <div className="flex flex-col gap-4 text-sm">
              {section.rows.map((row) => (
                <div key={row.labelKey} className="grid grid-cols-5 gap-2">
                  <p className="text-text-2">{t(row.labelKey)}</p>
                  <dl className="contents">
                    {PLAN_COLUMNS.map((column) => (
                      <div key={column.key} className="flex flex-col gap-1">
                        <dt className="sr-only">{t(column.labelKey)}</dt>
                        <dd className="text-text-1">
                          {t(row[column.valueKey])}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
};
