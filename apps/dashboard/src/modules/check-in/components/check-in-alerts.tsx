import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import {
  AlertTriangleIcon,
  InfoIcon,
  type LucideIcon,
  XCircleIcon,
} from "lucide-react";
import type { CheckInBlocker, CheckInWarning } from "../lib/types";

type Props = {
  blocker: CheckInBlocker | null;
  warnings: CheckInWarning[];
  activeDateLabel: string;
};

type Tone = "deny" | "warn" | "info";

/**
 * Stacked alert cards for the active date. Blockers and warnings share one
 * restrained card style — subtle tinted background + hairline border, no thick
 * left bar except the deny (revoked) accent.
 */
export const CheckInAlerts = ({
  blocker,
  warnings,
  activeDateLabel,
}: Props) => {
  const t = useTranslation();
  const cards: { key: string; tone: Tone; title: string; body: string }[] = [];

  if (blocker?.kind === "declined") {
    cards.push({
      key: "declined",
      tone: "deny",
      title: t("events.checkIn.alerts.declined.title"),
      body: t("events.checkIn.alerts.declined.body"),
    });
  }
  if (blocker?.kind === "pending") {
    cards.push({
      key: "pending",
      tone: "warn",
      title: t("events.checkIn.alerts.approvalPending.title"),
      body: t("events.checkIn.alerts.approvalPending.body"),
    });
  }
  for (const warning of warnings) {
    if (warning.kind === "off-date") {
      cards.push({
        key: "off-date",
        tone: "warn",
        title: t("events.checkIn.alerts.offDate.title", {
          date: activeDateLabel,
        }),
        body: t("events.checkIn.alerts.offDate.body"),
      });
    } else {
      cards.push({
        key: "required-items",
        tone: "info",
        title: t("events.checkIn.alerts.requiredItems.title"),
        body: t("events.checkIn.alerts.requiredItems.body", {
          count: warning.count,
        }),
      });
    }
  }

  if (cards.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      {cards.map((card) => (
        <AlertCard
          key={card.key}
          tone={card.tone}
          title={card.title}
          body={card.body}
        />
      ))}
    </div>
  );
};

const TONES: Record<
  Tone,
  { container: string; icon: LucideIcon; iconColor: string }
> = {
  deny: {
    container:
      "border-l-2 border-l-status-red border-status-red/25 bg-status-red-soft",
    icon: XCircleIcon,
    iconColor: "text-status-red",
  },
  warn: {
    container: "border-status-orange/25 bg-status-orange-soft",
    icon: AlertTriangleIcon,
    iconColor: "text-status-orange",
  },
  info: {
    container: "border-brand/20 bg-brand-soft",
    icon: InfoIcon,
    iconColor: "text-brand",
  },
};

const AlertCard = ({
  tone,
  title,
  body,
}: {
  tone: Tone;
  title: string;
  body: string;
}) => {
  const config = TONES[tone];
  const Icon = config.icon;
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-lg border px-3 py-2.5",
        config.container,
      )}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", config.iconColor)} />
      <div className="min-w-0">
        <div className="font-semibold text-[11.5px] text-foreground">
          {title}
        </div>
        <div className="mt-0.5 text-[11.5px] text-text-2 leading-relaxed">
          {body}
        </div>
      </div>
    </div>
  );
};
