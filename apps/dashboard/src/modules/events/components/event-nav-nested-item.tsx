import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import {
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@runsheet/ui/components/ui/sidebar";
import { Link } from "@tanstack/react-router";
import { ChevronRightIcon, type LucideIcon } from "lucide-react";
import { useEffect, useId, useState } from "react";
import type { EventNavLinkParams } from "@/modules/events/components/event-nav-item";
import type { EventNavLeaf } from "@/modules/events/lib/event-nav-items";

type EventNavNestedItemProps = {
  labelKey: TranslationKey;
  to: EventNavLeaf["to"];
  params: EventNavLinkParams;
  icon: LucideIcon;
  active: boolean;
  items: readonly (EventNavLeaf & { active: boolean })[];
};

/**
 * Expandable nav row: the parent navigates to its own section while a separate
 * caret toggles the nested child links. Expands by default when the parent or any
 * child is active so the active row is never hidden.
 */
export const EventNavNestedItem = ({
  labelKey,
  to,
  params,
  icon: Icon,
  active,
  items,
}: EventNavNestedItemProps) => {
  const t = useTranslation();
  const subId = useId();
  const hasActiveChild = items.some((child) => child.active);
  const [open, setOpen] = useState(active || hasActiveChild);
  const label = t(labelKey);

  // Re-open when navigation makes this item (or one of its children) active so the
  // active row is never hidden, without fighting a manual collapse on the same route.
  useEffect(() => {
    if (active || hasActiveChild) setOpen(true);
  }, [active, hasActiveChild]);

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
            activeOptions={{ exact: true }}
            aria-current={active ? "page" : undefined}
          />
        }
      >
        <Icon aria-hidden="true" />
        <span>{label}</span>
      </SidebarMenuButton>
      <SidebarMenuAction
        aria-label={label}
        aria-expanded={open}
        aria-controls={subId}
        onClick={() => setOpen((value) => !value)}
        className="text-text-3 transition-transform data-[expanded=true]:rotate-90"
        data-expanded={open}
      >
        <ChevronRightIcon aria-hidden="true" />
      </SidebarMenuAction>
      {open ? (
        <SidebarMenuSub id={subId}>
          {items.map((child) => (
            <SidebarMenuSubItem key={child.key}>
              <SidebarMenuSubButton
                size="sm"
                isActive={child.active}
                className="font-normal data-active:font-medium"
                render={
                  <Link
                    to={child.to}
                    params={params}
                    activeOptions={{ exact: true }}
                    aria-current={child.active ? "page" : undefined}
                  />
                }
              >
                <span>{t(child.labelKey)}</span>
              </SidebarMenuSubButton>
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      ) : null}
    </SidebarMenuItem>
  );
};
