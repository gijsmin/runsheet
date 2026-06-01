import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import type { ReactNode } from "react";
import type { GuestlistEditorTab } from "@/modules/guestlists/lib/guestlist-route-state";

type GuestlistDetailTabsProps = {
  activeTab: GuestlistEditorTab;
  showFieldsTab: boolean;
  activeFieldCount: number;
  onChangeTab: (tab: GuestlistEditorTab) => void;
};

/** Renders the guestlist detail/fields tab strip. */
export const GuestlistDetailTabs = ({
  activeTab,
  showFieldsTab,
  activeFieldCount,
  onChangeTab,
}: GuestlistDetailTabsProps) => {
  const t = useTranslation();
  return (
    <div className="flex shrink-0 border-border-1 border-b px-4">
      <TabButton
        active={activeTab === "details"}
        onClick={() => onChangeTab("details")}
      >
        {t("guestlists.detail.detailsTab")}
      </TabButton>
      {showFieldsTab ? (
        <TabButton
          active={activeTab === "fields"}
          onClick={() => onChangeTab("fields")}
        >
          {t("guestlists.detail.customFieldsTab")}
          <span className="rounded bg-surface-3 px-1.5 text-or text-text-3">
            {activeFieldCount}
          </span>
        </TabButton>
      ) : null}
    </div>
  );
};

const TabButton = ({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: ReactNode;
  onClick: () => void;
}) => (
  <button
    type="button"
    className={cn(
      "relative inline-flex items-center gap-2 px-3 py-2.5 font-medium text-xs",
      active ? "text-foreground" : "text-text-3 hover:text-foreground",
      active &&
        "after:absolute after:right-2 after:bottom-[-1px] after:left-2 after:h-0.5 after:rounded-full after:bg-foreground",
    )}
    onClick={onClick}
  >
    {children}
  </button>
);
