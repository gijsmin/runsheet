import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  getAvatarInitials,
} from "@runsheet/ui/components/ui/avatar";
import { seedToColors } from "@runsheet/ui/lib/seed";
import type { Viewer } from "@/modules/account/api/use-viewer";

type AccountDialogIdentityProps = {
  viewer: Viewer;
};

/** Identity block shown at the top of the desktop left rail. */
export const AccountDialogIdentity = ({
  viewer,
}: AccountDialogIdentityProps) => {
  const displayName = getDisplayName(viewer);

  return (
    <div className="flex items-center gap-2 px-2 pt-1 pb-3">
      <Avatar
        role="img"
        aria-label={displayName}
        size="sm"
        className="rounded-full"
      >
        <AvatarImage src={viewer.avatar?.url ?? undefined} alt="" />
        <AvatarFallback style={seedToColors(viewer.id)}>
          {getAvatarInitials(displayName)}
        </AvatarFallback>
      </Avatar>
      <div className="grid min-w-0 flex-1 text-left leading-tight">
        <span className="truncate text-xs font-medium text-foreground">
          {displayName}
        </span>
        <span className="truncate text-xs text-muted-foreground">
          {viewer.email}
        </span>
      </div>
    </div>
  );
};

const getDisplayName = (viewer: Viewer): string => {
  const fullName = [viewer.firstName, viewer.lastName]
    .filter(Boolean)
    .join(" ");
  return fullName || viewer.email;
};
