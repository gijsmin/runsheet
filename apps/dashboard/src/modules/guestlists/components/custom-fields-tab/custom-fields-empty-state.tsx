import { useTranslation } from "@runsheet/i18n";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@runsheet/ui/components/ui/empty";
import { ListPlusIcon } from "lucide-react";

export const CustomFieldsEmptyState = ({
  hiddenArchivedState,
}: {
  hiddenArchivedState: boolean;
}) => {
  const t = useTranslation();
  return (
    <Empty className="min-h-0 gap-2 px-2 py-6">
      <EmptyHeader className="gap-1.5">
        <EmptyMedia variant="icon" className="size-8 [&_svg]:size-4">
          <ListPlusIcon aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle className="font-medium text-sm">
          {hiddenArchivedState
            ? t("guestlists.customFields.hiddenArchivedTitle")
            : t("guestlists.customFields.emptyTitle")}
        </EmptyTitle>
        <EmptyDescription className="max-w-sm text-text-3 text-xs">
          {hiddenArchivedState
            ? t("guestlists.customFields.hiddenArchivedDescription")
            : t("guestlists.customFields.emptyDescription")}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
};
