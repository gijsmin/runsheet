import { useTranslation } from "@runsheet/i18n";
import { Tabs, TabsList, TabsTrigger } from "@runsheet/ui/components/ui/tabs";
import {
  BellIcon,
  GlobeIcon,
  LockIcon,
  MonitorIcon,
  UserIcon,
} from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import {
  ACCOUNT_TABS,
  type AccountTab,
} from "@/modules/account/lib/account-dialog-search";

type AccountTabNavProps = {
  active: AccountTab;
  onChange: (tab: AccountTab) => void;
  layout: "vertical" | "horizontal";
};

const PLACEHOLDER_TABS = [] as const satisfies ReadonlyArray<AccountTab>;

const isPlaceholder = (tab: AccountTab): boolean =>
  (PLACEHOLDER_TABS as readonly string[]).includes(tab);

const TAB_ICONS: Record<AccountTab, ComponentType<SVGProps<SVGSVGElement>>> = {
  profile: UserIcon,
  password: LockIcon,
  sessions: MonitorIcon,
  google: GlobeIcon,
  notifications: BellIcon,
};

const TAB_LABEL_KEYS = {
  profile: "account.tabs.profile.label",
  password: "account.tabs.password.label",
  sessions: "account.tabs.sessions.label",
  google: "account.tabs.google.label",
  notifications: "account.tabs.notifications.label",
} as const;

/**
 * Tab navigation for the account dialog. Both layouts use the shared
 * Tabs primitive so keyboard navigation and roles stay consistent
 * across desktop and mobile. The horizontal layout relies on its
 * parent container for horizontal scrolling.
 */
export const AccountTabNav = ({
  active,
  onChange,
  layout,
}: AccountTabNavProps) => {
  const t = useTranslation();

  if (layout === "vertical") {
    return (
      <Tabs
        orientation="vertical"
        value={active}
        onValueChange={(value) => onChange(value as AccountTab)}
        className="w-full"
      >
        <TabsList variant="line" className="w-full items-stretch gap-1 p-0">
          {ACCOUNT_TABS.map((tab) => {
            const Icon = TAB_ICONS[tab];
            return (
              <TabsTrigger
                key={tab}
                value={tab}
                className="h-8 justify-start rounded-md px-2 font-normal text-sidebar-foreground after:hidden hover:text-sidebar-accent-foreground data-active:font-medium data-active:text-sidebar-accent-foreground group-data-[variant=line]/tabs-list:hover:bg-sidebar-menu-hover group-data-[variant=line]/tabs-list:data-active:bg-sidebar-accent dark:group-data-[variant=line]/tabs-list:data-active:bg-sidebar-accent"
              >
                <Icon aria-hidden="true" />
                <span>{t(TAB_LABEL_KEYS[tab])}</span>
                {isPlaceholder(tab) ? (
                  <span className="ml-auto shrink-0 text-or font-normal text-sidebar-foreground/50">
                    {t("account.tabs.comingSoon")}
                  </span>
                ) : null}
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>
    );
  }

  return (
    <Tabs
      orientation="horizontal"
      value={active}
      onValueChange={(value) => onChange(value as AccountTab)}
    >
      <TabsList variant="pill">
        {ACCOUNT_TABS.map((tab) => {
          const Icon = TAB_ICONS[tab];
          return (
            <TabsTrigger key={tab} value={tab}>
              <Icon aria-hidden="true" />
              <span>{t(TAB_LABEL_KEYS[tab])}</span>
              {isPlaceholder(tab) ? (
                <span className="ml-1 text-or font-normal text-text-4">
                  {t("account.tabs.comingSoon")}
                </span>
              ) : null}
            </TabsTrigger>
          );
        })}
      </TabsList>
    </Tabs>
  );
};
