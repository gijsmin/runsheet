import { useTranslation } from "@runsheet/i18n";
import { EmptyStateCard } from "@runsheet/ui/components/feedback/empty-state-card";
import { Button } from "@runsheet/ui/components/ui/button";
import { FileTextIcon, PlusIcon } from "lucide-react";
import type { GuestlistFilter } from "@/modules/guestlists/components/guestlist-list-panel";

type GuestlistEmptyStateProps = {
  hasGuestlists: boolean;
  filter: GuestlistFilter;
  search: string;
  canCreate: boolean;
  limitReached: boolean;
  onCreate: () => void;
};

export const GuestlistEmptyState = ({
  hasGuestlists,
  filter,
  search,
  canCreate,
  limitReached,
  onCreate,
}: GuestlistEmptyStateProps) => {
  const t = useTranslation();
  const copy = emptyGuestlistCopy({ hasGuestlists, filter, search, t });
  if (!hasGuestlists) {
    return (
      <div className="flex min-h-full items-center justify-center px-6 py-16">
        <EmptyStateCard
          variant="plain"
          size="compact"
          className="mx-auto max-w-[520px]"
          icon={FileTextIcon}
          title={copy.title}
          description={copy.description}
          actions={
            <Button
              type="button"
              disabled={!canCreate || limitReached}
              onClick={onCreate}
            >
              <PlusIcon data-icon="inline-start" aria-hidden="true" />
              {t("guestlists.actions.newGuestlist")}
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="p-4">
      <EmptyStateCard
        variant="muted"
        size="compact"
        title={copy.title}
        description={copy.description}
      />
    </div>
  );
};

type Translate = ReturnType<typeof useTranslation>;

const emptyGuestlistCopy = ({
  hasGuestlists,
  filter,
  search,
  t,
}: {
  hasGuestlists: boolean;
  filter: GuestlistFilter;
  search: string;
  t: Translate;
}): { title: string; description: string } => {
  if (!hasGuestlists) {
    return {
      title: t("guestlists.list.emptyTitle"),
      description: t("guestlists.list.emptyDescription"),
    };
  }
  if (search.trim().length > 0) {
    return {
      title: t("guestlists.list.searchEmptyTitle"),
      description: t("guestlists.list.searchEmptyDescription"),
    };
  }
  if (filter === "archived") {
    return {
      title: t("guestlists.list.archivedEmptyTitle"),
      description: t("guestlists.list.archivedEmptyDescription"),
    };
  }
  if (filter === "active") {
    return {
      title: t("guestlists.list.activeEmptyTitle"),
      description: t("guestlists.list.activeEmptyDescription"),
    };
  }
  return {
    title: t("guestlists.list.filterEmptyTitle"),
    description: t("guestlists.list.filterEmptyDescription"),
  };
};
