import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { PlusIcon } from "lucide-react";
import type { ReactNode } from "react";

export const EventMembersPageShell = ({
  children,
  canMutate,
  addDisabled,
  onAdd,
}: {
  children: ReactNode;
  canMutate: boolean;
  addDisabled: boolean;
  onAdd: () => void;
}) => {
  const t = useTranslation();
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 py-6">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="font-semibold text-foreground text-xl tracking-tight">
            {t("events.settings.memberships.title")}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-text-2">
            {t("events.settings.memberships.subtitle")}
          </p>
        </div>
        {canMutate ? (
          <Button
            type="button"
            className="self-start md:self-auto"
            disabled={addDisabled}
            onClick={onAdd}
          >
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            {t("events.settings.memberships.addMember")}
          </Button>
        ) : null}
      </header>
      {children}
    </div>
  );
};
