import { GoogleTab } from "@/modules/account/components/google-tab";
import { NotificationsTab } from "@/modules/account/components/notifications-tab";
import { PasswordTab } from "@/modules/account/components/password-tab";
import { ProfileTab } from "@/modules/account/components/profile-tab";
import { SessionsTab } from "@/modules/account/components/sessions-tab";
import { TabComingSoon } from "@/modules/account/components/tab-coming-soon";
import type { AccountTab } from "@/modules/account/lib/account-dialog-search";

type AccountTabPanelProps = {
  active: AccountTab;
};

/**
 * Right-pane router for the account dialog. Renders the active tab's
 * content. Remaining future tabs render a shared "Coming soon" placeholder.
 */
export const AccountTabPanel = ({ active }: AccountTabPanelProps) => {
  if (active === "profile") return <ProfileTab />;
  if (active === "password") return <PasswordTab />;
  if (active === "sessions") return <SessionsTab />;
  if (active === "google") return <GoogleTab />;
  if (active === "notifications") return <NotificationsTab />;
  return <TabComingSoon kind={active} />;
};
