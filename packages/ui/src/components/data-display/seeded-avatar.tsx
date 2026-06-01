import type { ComponentProps } from "react";
import { seedToColors } from "../../lib/seed";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  getAvatarInitials,
} from "../ui/avatar";

export type SeededAvatarProps = Omit<
  ComponentProps<typeof Avatar>,
  "children"
> & {
  name: string;
  seed: string;
  imageAlt?: string | undefined;
  imageUrl?: string | null | undefined;
};

/** Image-or-initials avatar with deterministic fallback colour for stable entities. */
export const SeededAvatar = ({
  name,
  seed,
  imageAlt = "",
  imageUrl,
  className,
  role = "img",
  ...props
}: SeededAvatarProps) => {
  const { "aria-label": ariaLabel, ...avatarProps } = props;

  return (
    <Avatar
      role={role}
      aria-label={ariaLabel ?? name}
      className={className}
      {...avatarProps}
    >
      {imageUrl ? <AvatarImage src={imageUrl} alt={imageAlt} /> : null}
      <AvatarFallback style={seedToColors(seed)}>
        {getAvatarInitials(name)}
      </AvatarFallback>
    </Avatar>
  );
};
