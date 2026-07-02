import { Button } from "@runsheet/ui/components/ui/button";
import type { ReactNode } from "react";
import { EDITOR_ICON_BUTTON_CLASS } from "../../lib/editor-control-styles";

export const RichTextToolbarButton = ({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) => (
  <Button
    type="button"
    size="icon-sm"
    variant="ghost"
    className={EDITOR_ICON_BUTTON_CLASS}
    aria-label={label}
    aria-pressed={active ?? false}
    disabled={disabled}
    onMouseDown={(event) => event.preventDefault()}
    onClick={onClick}
  >
    {children}
  </Button>
);
