import { Card, CardContent } from "@runsheet/ui/components/ui/card";
import type { ReactNode } from "react";
import {
  StripeFooter,
  SuccessActions,
  SuccessHeader,
  SuccessRows,
} from "./primitives";
import type {
  BillingSuccessAction,
  BillingSuccessRow,
  BillingSuccessTone,
} from "./types";

type SuccessLayoutProps = {
  tone: BillingSuccessTone;
  title: string;
  body: ReactNode;
  rows: BillingSuccessRow[];
  primaryAction: BillingSuccessAction;
  secondaryAction: BillingSuccessAction;
  footer: string;
};

export const DesktopSuccessCard = ({
  tone,
  title,
  body,
  rows,
  primaryAction,
  secondaryAction,
  footer,
}: SuccessLayoutProps) => (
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

export const MobileSuccessLayout = ({
  tone,
  title,
  body,
  rows,
  primaryAction,
  secondaryAction,
  footer,
}: SuccessLayoutProps) => (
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
