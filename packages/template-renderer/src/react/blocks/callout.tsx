import {
  CircleCheckIcon,
  CircleXIcon,
  InfoIcon,
  TriangleAlertIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import type { CalloutTone } from "../../enums";
import type { ResolvedCallout } from "../../model";
import { calloutPalette } from "../../presentation";

const CALLOUT_ICON: Record<CalloutTone, typeof InfoIcon> = {
  info: InfoIcon,
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  danger: CircleXIcon,
};

export const Callout = ({
  node,
  children,
}: {
  node: ResolvedCallout;
  children: ReactNode;
}) => {
  const palette = calloutPalette(node.tone);
  const Icon = CALLOUT_ICON[node.tone] ?? InfoIcon;
  return (
    <div
      className="flex gap-3 rounded-lg border px-4 py-4"
      style={{
        backgroundColor: palette.background,
        borderColor: palette.border,
      }}
    >
      <Icon
        className="mt-px size-5 shrink-0"
        style={{ color: palette.icon }}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
};
