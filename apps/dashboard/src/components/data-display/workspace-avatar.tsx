import { SeededAvatar } from "@runsheet/ui/components/data-display/seeded-avatar";
import type { AvatarSize } from "@runsheet/ui/components/ui/avatar";
import { cn } from "@runsheet/ui/lib/utils";

type Size = "xs" | "sm" | "md" | "lg" | "xl";

interface WorkspaceAvatarProps {
  workspace: {
    id: string;
    name: string;
    logo?: { url?: string | null } | null;
  };
  size?: Size;
  className?: string;
  shape?: "circle" | "square";
}

/** Workspace avatar — renders the workspace logo when available, otherwise seed-coloured initials. */
export function WorkspaceAvatar({
  workspace,
  size,
  className,
  shape = "square",
}: WorkspaceAvatarProps) {
  const avatarSize: AvatarSize =
    size === undefined || size === "md" ? "default" : size;

  return (
    <SeededAvatar
      name={workspace.name}
      seed={workspace.id}
      imageUrl={workspace.logo?.url}
      size={avatarSize}
      className={cn(shape === "square" && "rounded-md", className)}
    />
  );
}
