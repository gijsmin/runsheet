import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { formatAbsoluteDate } from "@/lib/format-date";
import { describeLastEdited } from "../../lib/format-last-edited";

/** Muted relative "Last edited" label shared by the table and mobile rows. */
export const TemplateLastEditedCell = ({
  value,
  className,
}: {
  value: string;
  className?: string;
}) => {
  const t = useTranslation();
  const descriptor = describeLastEdited(value, Date.now());

  const label =
    descriptor.kind === "today"
      ? t("templates.list.lastEdited.today", { time: descriptor.time })
      : descriptor.kind === "yesterday"
        ? t("templates.list.lastEdited.yesterday")
        : descriptor.kind === "daysAgo"
          ? t("templates.list.lastEdited.daysAgo", { count: descriptor.count })
          : descriptor.kind === "lastWeek"
            ? t("templates.list.lastEdited.lastWeek")
            : formatAbsoluteDate(value);

  return <span className={cn("text-text-3 text-xs", className)}>{label}</span>;
};
