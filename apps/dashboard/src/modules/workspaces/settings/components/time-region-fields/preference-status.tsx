import { useTranslation } from "@runsheet/i18n";
import type { TimeRegionField } from "@/modules/workspaces/settings/lib/time-region-preferences";

export const PreferenceStatus = ({
  fallbackValue,
  field,
  id,
  preview,
  timezone,
}: {
  fallbackValue?: string | null | undefined;
  field?: TimeRegionField | undefined;
  id: string;
  preview?: string | null | undefined;
  timezone?: string | null | undefined;
}) => {
  const t = useTranslation();
  const label =
    fallbackValue ??
    (field === "defaultTimezone" && preview && timezone
      ? t("workspaceSettings.timeRegion.defaultTimezone.preview", {
          time: preview,
          timezone,
        })
      : null);

  if (!label) return null;

  return (
    <p
      id={id}
      className="text-xs leading-normal text-text-3"
      role="status"
      aria-live="polite"
    >
      {label}
    </p>
  );
};
