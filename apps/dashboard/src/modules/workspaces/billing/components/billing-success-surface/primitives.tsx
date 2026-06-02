import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import { ArrowRightIcon, CheckIcon, Clock3Icon } from "lucide-react";
import type { ReactNode } from "react";
import type {
  BillingSuccessAction,
  BillingSuccessRow,
  BillingSuccessTone,
} from "./types";

export const SuccessHeader = ({
  tone,
  title,
  body,
  mobile = false,
}: {
  tone: BillingSuccessTone;
  title: string;
  body: ReactNode;
  mobile?: boolean;
}) => {
  const toneStyle = toneStyles[tone];
  const Icon = toneStyle.icon;

  return (
    <div
      className={cn(
        "flex flex-col items-center text-center",
        mobile ? "gap-4" : "gap-5",
      )}
    >
      <div
        className={cn(
          "flex size-14 items-center justify-center rounded-full",
          toneStyle.iconWrap,
        )}
      >
        <Icon aria-hidden="true" className="size-7" />
      </div>
      <div className="flex flex-col items-center gap-2">
        <h1 className="font-heading font-semibold text-base text-foreground leading-tight">
          {title}
        </h1>
        <p className="max-w-2xl text-sm text-text-3 leading-normal">{body}</p>
      </div>
    </div>
  );
};

export const SuccessRows = ({
  rows,
  mobile = false,
}: {
  rows: BillingSuccessRow[];
  mobile?: boolean;
}) => (
  <dl
    className={cn(
      "w-full rounded-lg border border-border-2 bg-muted",
      mobile ? "px-4 py-4" : "px-6 py-5",
    )}
  >
    <div className={cn("flex flex-col", mobile ? "gap-3" : "gap-4")}>
      {rows.map((row) => (
        <div
          className="flex items-baseline justify-between gap-4"
          key={row.label}
        >
          <dt className="text-left text-sm text-text-3">{row.label}</dt>
          <dd className="text-right font-semibold text-foreground text-sm">
            {row.value}
          </dd>
        </div>
      ))}
    </div>
  </dl>
);

export const SuccessActions = ({
  primaryAction,
  secondaryAction,
  secondaryVariant,
}: {
  primaryAction: BillingSuccessAction;
  secondaryAction: BillingSuccessAction;
  secondaryVariant: "ghost" | "outline";
}) => (
  <div className="flex w-full flex-col gap-3">
    <ActionButton action={primaryAction} />
    <ActionButton action={secondaryAction} variant={secondaryVariant} />
  </div>
);

export const StripeFooter = ({ footer }: { footer: string }) => (
  <p className="flex items-center justify-center gap-3 text-center text-text-3 text-xs">
    <span
      aria-hidden="true"
      className="font-heading font-semibold text-foreground text-xs italic"
    >
      s
    </span>
    <span>{footer}</span>
  </p>
);

const ActionButton = ({
  action,
  variant,
}: {
  action: BillingSuccessAction;
  variant?: "ghost" | "outline";
}) => {
  const content = (
    <>
      <span>{action.label}</span>
      {action.showArrow ? (
        <ArrowRightIcon
          aria-hidden="true"
          className="size-5"
          data-icon="inline-end"
        />
      ) : null}
    </>
  );

  if (action.node) {
    return (
      <Button
        className="w-full gap-2 text-base"
        nativeButton={false}
        render={action.node}
        size="lg"
        variant={variant}
      >
        {content}
      </Button>
    );
  }

  return (
    <Button
      className="w-full gap-2 text-base"
      onClick={action.onClick}
      size="lg"
      type="button"
      variant={variant}
    >
      {content}
    </Button>
  );
};

const toneStyles: Record<
  BillingSuccessTone,
  { iconWrap: string; icon: typeof CheckIcon }
> = {
  success: {
    iconWrap: "bg-status-green-soft text-status-green-fg",
    icon: CheckIcon,
  },
  pending: {
    iconWrap: "bg-indigo-50 text-primary",
    icon: Clock3Icon,
  },
};
