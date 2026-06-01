import { useTranslation } from "@runsheet/i18n";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@runsheet/ui/components/ui/empty";
import { CompactSelect } from "@/components/drawer/drawer-section";

export type DrawerRoleOption = {
  id: string;
  name: string;
  description?: string | null;
  key?: string | null;
};

/** Inline role card inside member/invitation drawers: name + description + compact role select. */
export const DrawerRoleCard = ({
  role,
  roles,
  disabled,
  busy,
  description,
  onRoleChange,
}: {
  role: DrawerRoleOption;
  roles: readonly DrawerRoleOption[];
  disabled: boolean;
  busy?: boolean | undefined;
  description: string;
  onRoleChange: (roleId: string) => void;
}) => (
  <div className="flex items-center justify-between gap-4 rounded-lg border border-border-1 bg-surface px-3.5 py-2.5">
    <div className="min-w-0">
      <div className="truncate text-xs font-semibold">{role.name}</div>
      <p className="mt-0.5 max-w-[19rem] text-xxs leading-4 text-text-3">
        {description}
      </p>
    </div>
    <CompactSelect
      ariaLabel={role.name}
      value={role.id}
      valueLabel={role.name}
      options={roles}
      disabled={disabled || !!busy}
      className="w-[150px]"
      onValueChange={onRoleChange}
    />
  </div>
);

/** Empty placeholder shown when a member/invitation has access to all events with no grants. */
export const EventAccessAllEventsBox = () => {
  const t = useTranslation();
  return (
    <Empty className="min-h-[92px] border border-border-1 bg-surface px-4 py-5">
      <EmptyHeader className="gap-1">
        <EmptyTitle>
          <div className="text-xs font-medium">
            {t("members.eventAccess.allEventsTitle")}
          </div>
        </EmptyTitle>
        <EmptyDescription className="text-xxs text-text-3">
          {t("members.eventAccess.allEventsNoGrants")}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
};
