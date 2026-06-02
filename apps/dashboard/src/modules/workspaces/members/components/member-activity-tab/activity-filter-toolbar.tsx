import { useTranslation } from "@runsheet/i18n";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@runsheet/ui/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@runsheet/ui/components/ui/select";
import { CalendarIcon, FilterIcon, SearchIcon } from "lucide-react";
import type { ReactNode } from "react";
import { activityTypeLabel } from "@/modules/workspaces/activity/lib/activity-feed";

export const MEMBER_ACTIVITY_TYPES = [
  "workspace.member_invited",
  "workspace.invitation_revoked",
  "workspace.member_joined",
  "workspace.member_role_changed",
  "workspace.member_removed",
  "workspace.member_left",
  "workspace.ownership_transferred",
  "event.membership_granted",
  "event.membership_revoked",
] as const;

export const MemberActivityFilterToolbar = ({
  search,
  eventId,
  type,
  eventOptions,
  onSearchChange,
  onEventIdChange,
  onTypeChange,
}: {
  search: string;
  eventId: string;
  type: string;
  eventOptions: readonly { id: string; name: string }[];
  onSearchChange: (value: string) => void;
  onEventIdChange: (value: string) => void;
  onTypeChange: (value: string) => void;
}) => {
  const t = useTranslation();
  return (
    <div className="flex items-center gap-1.5 px-5 py-2">
      <InputGroup size="sm" className="min-w-0 flex-1">
        <InputGroupAddon>
          <SearchIcon aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          value={search}
          placeholder={t("members.activity.searchPlaceholder")}
          aria-label={t("members.activity.searchLabel")}
          onChange={(event) => onSearchChange(event.currentTarget.value)}
        />
      </InputGroup>
      <ActivityFilterChip
        ariaLabel={t("members.activity.eventFilter")}
        label={t("members.activity.eventFilter")}
        icon={<CalendarIcon aria-hidden="true" />}
        value={eventId}
        onValueChange={onEventIdChange}
      >
        <SelectItem value="all">{t("members.activity.allEvents")}</SelectItem>
        {eventOptions.map((event) => (
          <SelectItem key={event.id} value={event.id}>
            {event.name}
          </SelectItem>
        ))}
      </ActivityFilterChip>
      <ActivityFilterChip
        ariaLabel={t("members.activity.typeFilter")}
        label={t("members.activity.typeFilter")}
        icon={<FilterIcon aria-hidden="true" />}
        value={type}
        onValueChange={onTypeChange}
      >
        <SelectItem value="all">{t("members.activity.allTypes")}</SelectItem>
        {MEMBER_ACTIVITY_TYPES.map((activityType) => (
          <SelectItem key={activityType} value={activityType}>
            {activityTypeLabel(activityType)}
          </SelectItem>
        ))}
      </ActivityFilterChip>
    </div>
  );
};

const ActivityFilterChip = ({
  ariaLabel,
  label,
  icon,
  value,
  onValueChange,
  children,
}: {
  ariaLabel: string;
  label: string;
  icon: ReactNode;
  value: string;
  onValueChange: (value: string) => void;
  children: ReactNode;
}) => (
  <Select
    value={value}
    onValueChange={(nextValue) => {
      if (nextValue !== null) onValueChange(nextValue);
    }}
  >
    <SelectTrigger size="sm" aria-label={ariaLabel}>
      {icon}
      <span>{label}</span>
    </SelectTrigger>
    <SelectContent
      align="end"
      alignItemWithTrigger={false}
      className="w-max min-w-(--anchor-width) max-w-[calc(100vw-2rem)]"
    >
      {children}
    </SelectContent>
  </Select>
);
