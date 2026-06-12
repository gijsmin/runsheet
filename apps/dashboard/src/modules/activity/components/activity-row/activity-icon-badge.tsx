import { cn } from "@runsheet/ui/lib/utils";
import {
  ActivityIcon,
  CalendarPlusIcon,
  CheckIcon,
  FileTextIcon,
  KeyIcon,
  Link2Icon,
  Link2OffIcon,
  MailIcon,
  MailXIcon,
  PencilIcon,
  RotateCcwIcon,
  ShieldIcon,
  ShieldOffIcon,
  TagIcon,
  Trash2Icon,
  UserCheckIcon,
  UserMinusIcon,
  UserPlusIcon,
  UserXIcon,
  XIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import type {
  ActivityDensity,
  ActivityTypeIcon,
  FormattedActivityRow,
} from "@/modules/activity/lib/activity-model";
import {
  activityDensityClasses,
  activityIconToneClassName,
} from "@/modules/activity/lib/activity-row-display";

export const ActivityIconBadge = ({
  icon,
  tone,
  density = "default",
}: {
  icon: ActivityTypeIcon;
  tone: FormattedActivityRow["tone"];
  density?: ActivityDensity;
}) => {
  const d = activityDensityClasses(density);
  return (
    <span
      className={cn(
        "mt-0.5 grid place-items-center",
        d.iconBadge,
        d.iconSvg,
        activityIconToneClassName(tone),
      )}
    >
      {renderActivityIcon(icon)}
    </span>
  );
};

const renderActivityIcon = (icon: ActivityTypeIcon): ReactNode => {
  switch (icon) {
    case "calendar":
      return <CalendarPlusIcon aria-hidden="true" />;
    case "check":
      return <CheckIcon aria-hidden="true" />;
    case "file":
      return <FileTextIcon aria-hidden="true" />;
    case "key":
      return <KeyIcon aria-hidden="true" />;
    case "link":
      return <Link2Icon aria-hidden="true" />;
    case "mail":
      return <MailIcon aria-hidden="true" />;
    case "mail-x":
      return <MailXIcon aria-hidden="true" />;
    case "pencil":
      return <PencilIcon aria-hidden="true" />;
    case "rotate":
      return <RotateCcwIcon aria-hidden="true" />;
    case "shield":
      return <ShieldIcon aria-hidden="true" />;
    case "shield-off":
      return <ShieldOffIcon aria-hidden="true" />;
    case "tag":
      return <TagIcon aria-hidden="true" />;
    case "trash":
      return <Trash2Icon aria-hidden="true" />;
    case "unlink":
      return <Link2OffIcon aria-hidden="true" />;
    case "user-check":
      return <UserCheckIcon aria-hidden="true" />;
    case "user-minus":
      return <UserMinusIcon aria-hidden="true" />;
    case "user-plus":
      return <UserPlusIcon aria-hidden="true" />;
    case "user-x":
      return <UserXIcon aria-hidden="true" />;
    case "x":
      return <XIcon aria-hidden="true" />;
    case "activity":
      return <ActivityIcon aria-hidden="true" />;
  }
};
