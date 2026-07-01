import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import type { ComponentProps } from "react";

/** Shared outline load-more button for activity timelines. */
export const ActivityLoadMoreButton = ({
  loading,
  label,
  loadingLabel,
  size = "xs",
  onLoadMore,
}: {
  loading: boolean;
  label: string;
  loadingLabel?: string | undefined;
  size?: ComponentProps<typeof Button>["size"];
  onLoadMore: () => void;
}) => {
  const t = useTranslation();

  return (
    <Button
      type="button"
      variant="outline"
      size={size}
      disabled={loading}
      onClick={onLoadMore}
    >
      {loading ? (loadingLabel ?? t("common.loading")) : label}
    </Button>
  );
};
