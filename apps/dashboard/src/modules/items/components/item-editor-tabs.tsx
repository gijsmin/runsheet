import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import type { ItemTab } from "@/modules/items/components/types";

type ItemEditorTabsProps = {
  tab: ItemTab;
  onChangeTab: (tab: ItemTab) => void;
};

/** Details / Rules tab bar inside the item editor. Controlled by `tab`;
 *  changes flow through `onChangeTab` (URL-state is owned by the route). */
export const ItemEditorTabs = ({ tab, onChangeTab }: ItemEditorTabsProps) => {
  const t = useTranslation();
  return (
    <nav
      data-component="ItemEditorTabs"
      className="flex shrink-0 gap-1 border-border-1 border-b px-3.5"
    >
      <TabButton
        active={tab === "details"}
        onClick={() => onChangeTab("details")}
      >
        {t("items.detail.detailsTab")}
      </TabButton>
      <TabButton active={tab === "rules"} onClick={() => onChangeTab("rules")}>
        {t("items.detail.rulesTab")}
      </TabButton>
    </nav>
  );
};

const TabButton = ({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: string;
}) => (
  <button
    type="button"
    aria-current={active ? "page" : undefined}
    className={cn(
      "relative inline-flex items-center gap-1.5 px-3 py-2.5 font-medium text-xs text-text-3 transition-colors hover:text-foreground",
      active &&
        "text-foreground after:absolute after:right-2 after:bottom-[-1px] after:left-2 after:h-0.5 after:rounded-t after:bg-foreground",
    )}
    onClick={onClick}
  >
    {children}
  </button>
);
