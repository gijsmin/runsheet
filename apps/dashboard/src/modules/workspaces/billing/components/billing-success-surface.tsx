import { Button } from "@runsheet/ui/components/ui/button";
import { Card, CardContent } from "@runsheet/ui/components/ui/card";
import { cn } from "@runsheet/ui/lib/utils";
import { ArrowRightIcon, CheckIcon, Clock3Icon } from "lucide-react";
import type { ReactElement, ReactNode } from "react";

type BillingSuccessTone = "success" | "pending";

type BillingSuccessRow = {
  label: string;
  value: string;
};

type BillingSuccessAction = {
  label: string;
  node?: ReactElement;
  onClick?: () => void;
  showArrow?: boolean;
};

type Props = {
  tone: BillingSuccessTone;
  title: string;
  body: ReactNode;
  desktopRows: BillingSuccessRow[];
  mobileRows: BillingSuccessRow[];
  primaryAction: BillingSuccessAction;
  secondaryAction: BillingSuccessAction;
  footer: string;
  ariaLive?: "off" | "polite";
};

export const BillingSuccessSurface = ({
  tone,
  title,
  body,
  desktopRows,
  mobileRows,
  primaryAction,
  secondaryAction,
  footer,
  ariaLive = "off",
}: Props) => {
  return (
    <section
      aria-live={ariaLive === "polite" ? "polite" : undefined}
      className="flex w-full flex-1"
    >
      <DesktopSuccessCard
        tone={tone}
        title={title}
        body={body}
        rows={desktopRows}
        primaryAction={primaryAction}
        secondaryAction={secondaryAction}
        footer={footer}
      />
      <MobileSuccessLayout
        tone={tone}
        title={title}
        body={body}
        rows={mobileRows}
        primaryAction={primaryAction}
        secondaryAction={secondaryAction}
        footer={footer}
      />
    </section>
  );
};

const DesktopSuccessCard = ({
  tone,
  title,
  body,
  rows,
  primaryAction,
  secondaryAction,
  footer,
}: {
  tone: BillingSuccessTone;
  title: string;
  body: ReactNode;
  rows: BillingSuccessRow[];
  primaryAction: BillingSuccessAction;
  secondaryAction: BillingSuccessAction;
  footer: string;
}) => (
  <div className="hidden w-full flex-1 items-center justify-center px-10 py-10 md:flex">
    <Card className="mx-auto w-full max-w-xl">
      <CardContent className="flex flex-col items-center gap-6 px-8 py-8">
        <SuccessHeader tone={tone} title={title} body={body} />
        <SuccessRows rows={rows} />
        <SuccessActions
          primaryAction={primaryAction}
          secondaryAction={secondaryAction}
          secondaryVariant="ghost"
        />
        <StripeFooter footer={footer} />
      </CardContent>
    </Card>
  </div>
);

const MobileSuccessLayout = ({
  tone,
  title,
  body,
  rows,
  primaryAction,
  secondaryAction,
  footer,
}: {
  tone: BillingSuccessTone;
  title: string;
  body: ReactNode;
  rows: BillingSuccessRow[];
  primaryAction: BillingSuccessAction;
  secondaryAction: BillingSuccessAction;
  footer: string;
}) => (
  <div className="flex w-full flex-1 items-center justify-center px-5 py-10 md:hidden">
    <div className="flex w-full max-w-sm flex-col items-center gap-6 text-center">
      <SuccessHeader tone={tone} title={title} body={body} mobile />
      <SuccessRows rows={rows} mobile />
      <SuccessActions
        primaryAction={primaryAction}
        secondaryAction={secondaryAction}
        secondaryVariant="ghost"
      />
      <StripeFooter footer={footer} />
    </div>
  </div>
);

const SuccessHeader = ({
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
          "flex items-center justify-center rounded-full",
          toneStyle.iconWrap,
          "size-14",
        )}
      >
        <Icon aria-hidden="true" className="size-7" />
      </div>
      <div className="flex flex-col items-center gap-2">
        <h1 className="font-heading text-base font-semibold leading-tight text-foreground">
          {title}
        </h1>
        <p className="max-w-2xl text-sm leading-normal text-text-3">{body}</p>
      </div>
    </div>
  );
};

const SuccessRows = ({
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
          <dd className="text-right text-sm font-semibold text-foreground">
            {row.value}
          </dd>
        </div>
      ))}
    </div>
  </dl>
);

const SuccessActions = ({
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

const StripeFooter = ({ footer }: { footer: string }) => (
  <p className="flex items-center justify-center gap-3 text-center text-xs text-text-3">
    <span
      aria-hidden="true"
      className="font-heading text-xs font-semibold italic text-foreground"
    >
      s
    </span>
    <span>{footer}</span>
  </p>
);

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
