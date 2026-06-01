import { useTranslation } from "@runsheet/i18n";
import { ErrorState } from "@runsheet/ui/components/feedback/error-state";
import { ButtonLink } from "@/components/routing/button-link";

type RouteNotFoundStateProps = {
  fullScreen?: boolean | undefined;
};

/** Generic route-level not-found state that does not reveal resource details. */
export const RouteNotFoundState = ({
  fullScreen = false,
}: RouteNotFoundStateProps) => {
  const t = useTranslation();
  return (
    <ErrorState
      fullScreen={fullScreen}
      eyebrow="404"
      title={t("errors.notFoundTitle")}
      description={t("errors.notFoundBody")}
      actions={
        <ButtonLink to="/" variant="outline" size="sm">
          {t("errors.notFoundCta")}
        </ButtonLink>
      }
    />
  );
};
