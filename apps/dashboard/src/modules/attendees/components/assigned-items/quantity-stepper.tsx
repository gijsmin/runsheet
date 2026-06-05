import { useTranslation } from "@runsheet/i18n";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@runsheet/ui/components/ui/input-group";
import { cn } from "@runsheet/ui/lib/utils";
import { MinusIcon, PlusIcon } from "lucide-react";

/**
 * Compact `− N +` quantity stepper (shadcn InputGroup: a centered numeric input
 * flanked by decrement/increment buttons). Typing is clamped to `[min, max]`;
 * `min` defaults to 0 so an edit can drop a group to empty (the orchestration
 * treats 0 as a full removal). The whole control matches the item selector's
 * InputGroup height/radius. Only the whole-control `disabled` dims the group —
 * a button at its limit is `aria-disabled` (a no-op) so the group stays lit.
 */
export const QuantityStepper = ({
  value,
  onChange,
  min = 0,
  max = 250,
  disabled = false,
  size = "default",
  className,
}: {
  value: number;
  onChange: (next: number) => void;
  min?: number | undefined;
  max?: number | undefined;
  disabled?: boolean | undefined;
  /** `sm` is a tighter 32px-tall stepper for the assign dialog / per-date rows. */
  size?: "default" | "sm" | undefined;
  className?: string | undefined;
}) => {
  const t = useTranslation();
  const clamp = (next: number) => Math.min(max, Math.max(min, next));
  const atMin = value <= min;
  const atMax = value >= max;
  const buttonSize = size === "sm" ? "icon-xs" : "icon-sm";

  return (
    <InputGroup size={size} className={cn("w-[7.5rem] shrink-0", className)}>
      <InputGroupAddon align="inline-start">
        <InputGroupButton
          size={buttonSize}
          aria-label={t("attendees.items.quantityDecrease")}
          aria-disabled={atMin || undefined}
          disabled={disabled}
          onClick={() => {
            if (!atMin) onChange(clamp(value - 1));
          }}
          className={cn(atMin && "pointer-events-none opacity-40")}
        >
          <MinusIcon className="size-3.5" aria-hidden />
        </InputGroupButton>
      </InputGroupAddon>

      <InputGroupInput
        inputMode="numeric"
        aria-label={t("attendees.items.quantityLabel")}
        value={String(value)}
        disabled={disabled}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, "");
          onChange(digits === "" ? min : clamp(Number.parseInt(digits, 10)));
        }}
        className="px-0 text-center font-medium text-sm tabular-nums"
      />

      <InputGroupAddon align="inline-end">
        <InputGroupButton
          size={buttonSize}
          aria-label={t("attendees.items.quantityIncrease")}
          aria-disabled={atMax || undefined}
          disabled={disabled}
          onClick={() => {
            if (!atMax) onChange(clamp(value + 1));
          }}
          className={cn(atMax && "pointer-events-none opacity-40")}
        >
          <PlusIcon className="size-3.5" aria-hidden />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
};
