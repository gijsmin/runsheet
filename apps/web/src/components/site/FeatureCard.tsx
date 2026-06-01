import { Card, CardContent } from "@runsheet/ui/components/ui/card";
import type { ComponentType, SVGProps } from "react";

type FeatureCardProps = {
  /** Zero-based position; rendered as a two-digit eyebrow (01, 02, …). */
  index: number;
  title: string;
  body: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
};

export function FeatureCard({
  index,
  title,
  body,
  icon: Icon,
}: FeatureCardProps) {
  return (
    <Card className="group relative rounded-2xl border-border-2 bg-surface shadow-hair transition hover:-translate-y-0.5 hover:border-border-3 hover:shadow-card">
      <CardContent className="p-6">
        <span className="label absolute right-5 top-5 text-[10.5px] text-text-3">
          {String(index + 1).padStart(2, "0")}
        </span>
        <span
          className="grid size-10 place-items-center rounded-lg border border-brand/20 bg-brand-soft text-brand-soft-fg"
          aria-hidden="true"
        >
          <Icon className="size-5" />
        </span>
        <h3 className="mt-4 text-[16.5px] font-semibold tracking-[-0.014em]">
          {title}
        </h3>
        <p className="mt-2 text-[14px] leading-relaxed text-text-2">{body}</p>
      </CardContent>
    </Card>
  );
}
