import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
} from "@runsheet/ui/components/ui/sidebar";
import type { ReactNode } from "react";

type EventNavGroupProps = {
  labelKey: TranslationKey | null;
  children: ReactNode;
};

/** A sidebar nav group; renders a muted group label only when one is provided. */
export const EventNavGroup = ({ labelKey, children }: EventNavGroupProps) => {
  const t = useTranslation();
  return (
    <SidebarGroup>
      {labelKey ? <SidebarGroupLabel>{t(labelKey)}</SidebarGroupLabel> : null}
      <SidebarGroupContent>
        <SidebarMenu>{children}</SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
};
