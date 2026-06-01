import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import {
  SidebarMenuButton,
  SidebarMenuItem,
} from "@runsheet/ui/components/ui/sidebar";
import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import type { EventNavTo } from "@/modules/events/lib/event-nav-items";

export type EventNavLinkParams = { workspaceSlug: string; eventSlug: string };

type EventNavItemProps = {
  labelKey: TranslationKey;
  to: EventNavTo;
  params: EventNavLinkParams;
  icon: LucideIcon;
  active: boolean;
};

/** A single top-level event sidebar nav row with a leading icon. */
export const EventNavItem = ({
  labelKey,
  to,
  params,
  icon: Icon,
  active,
}: EventNavItemProps) => {
  const t = useTranslation();
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        size="compact"
        isActive={active}
        className="font-normal data-active:font-medium"
        render={
          <Link
            to={to}
            params={params}
            aria-current={active ? "page" : undefined}
          />
        }
      >
        <Icon aria-hidden="true" />
        <span>{t(labelKey)}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
};
