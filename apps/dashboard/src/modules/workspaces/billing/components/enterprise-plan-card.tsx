import { useTranslation } from "@runsheet/i18n";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@runsheet/ui/components/ui/card";
import { cn } from "@runsheet/ui/lib/utils";
import { CheckIcon } from "lucide-react";
import { ENTERPRISE_CONTACT_COPY } from "@/modules/workspaces/billing/lib/billing-pricing-config";

type Props = {
  contactHref: string;
  isCurrent?: boolean;
};

export const EnterprisePlanCard = ({
  contactHref,
  isCurrent = false,
}: Props) => {
  const t = useTranslation();
  return (
    <Card className="border-border-1 bg-surface">
      <CardHeader className="gap-3 p-4 md:p-5 md:pb-3">
        <div className="hidden items-center justify-between md:flex">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">
              {t("billing.plans.enterprise.name")}
            </Badge>
            <span className="text-xs text-text-3">
              {t(ENTERPRISE_CONTACT_COPY.metaKey)}
            </span>
          </div>
          {isCurrent ? (
            <Badge className="bg-status-green-soft text-status-green-fg">
              {t("billing.currentPlanBadge")}
            </Badge>
          ) : null}
        </div>
        <div className="flex items-start justify-between gap-3 md:hidden">
          <CardTitle className="font-heading text-base">
            {t("billing.plans.enterprise.name")}
          </CardTitle>
          <Badge variant="secondary" className="text-text-2">
            {t(ENTERPRISE_CONTACT_COPY.metaKey)}
          </Badge>
        </div>
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="flex max-w-2xl flex-col gap-2">
            <CardTitle className="hidden font-heading text-xl md:block">
              {t(ENTERPRISE_CONTACT_COPY.titleKey)}
            </CardTitle>
            <CardDescription>
              <span className="md:hidden">
                {t("billing.plans.enterprise.mobileTagline")}
              </span>
              <span className="hidden md:inline">
                {t(ENTERPRISE_CONTACT_COPY.bodyKey)}
              </span>
            </CardDescription>
          </div>
          <div className="hidden flex-col gap-2 md:flex md:min-w-56">
            <Button
              nativeButton={false}
              size="sm"
              render={
                <a href={contactHref} rel="noopener noreferrer">
                  {t("billing.actions.contactUs")}
                </a>
              }
            />
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 p-4 pt-0 text-sm text-text-2 md:p-5 md:pt-0">
        <ul className="grid gap-x-6 gap-y-2 md:grid-cols-2">
          {ENTERPRISE_CONTACT_COPY.bulletKeys.map((bulletKey) => (
            <li key={bulletKey} className="flex items-start gap-2">
              <CheckIcon
                aria-hidden="true"
                className="mt-0.5 size-3.5 shrink-0 text-status-green-fg"
              />
              <span>{t(bulletKey)}</span>
            </li>
          ))}
        </ul>
        <Button
          nativeButton={false}
          size="sm"
          className="w-full md:hidden"
          render={
            <a href={contactHref} rel="noopener noreferrer">
              {t("billing.actions.contactUs")}
            </a>
          }
        />
        <p className={cn("text-xs text-text-3", "hidden md:block")}>
          {t(ENTERPRISE_CONTACT_COPY.replyKey)}
        </p>
      </CardContent>
    </Card>
  );
};
