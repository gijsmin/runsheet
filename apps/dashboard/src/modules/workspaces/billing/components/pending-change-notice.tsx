import { useTranslation } from "@runsheet/i18n";
import { CalendarClockIcon } from "lucide-react";

type Props = {
  planLabel: string;
  effectiveAtLabel: string | null;
};

export const PendingChangeNotice = ({ planLabel, effectiveAtLabel }: Props) => {
  const t = useTranslation();
  if (!effectiveAtLabel) return null;
  return (
    <div
      role="status"
      className="flex items-start gap-2 rounded-lg border border-border-1 bg-surface-2 px-4 py-3 text-sm text-text-2"
    >
      <CalendarClockIcon
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0"
      />
      <p>
        {t("billing.card.pendingChange", {
          plan: planLabel,
          date: effectiveAtLabel,
        })}
      </p>
    </div>
  );
};
