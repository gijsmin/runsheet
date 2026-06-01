import { Card, CardContent } from "@runsheet/ui/components/ui/card";
import { cn } from "@runsheet/ui/lib/utils";

type PricingCardProps = {
  name: string;
  blurb: string;
  /** Highlight the recommended tier (the Free card in the design). */
  featured?: boolean;
  /** Corner label shown on the featured card (e.g. "Start here"). */
  featuredLabel?: string;
};

export function PricingCard({
  name,
  blurb,
  featured = false,
  featuredLabel,
}: PricingCardProps) {
  return (
    <Card
      className={cn(
        "relative rounded-2xl shadow-hair",
        featured
          ? "border border-brand bg-brand-soft/60 ring-1 ring-inset ring-brand/15"
          : "border border-border-2 bg-surface",
      )}
    >
      <CardContent className="p-5">
        {featured && featuredLabel ? (
          <span className="label absolute right-4 top-4 rounded-full bg-brand px-2 py-0.5 text-[9px] font-medium text-primary-foreground">
            {featuredLabel}
          </span>
        ) : null}
        <div
          className={cn(
            "text-[15px] font-semibold",
            featured && "text-brand-soft-fg",
          )}
        >
          {name}
        </div>
        <p className="mt-1.5 text-[13px] leading-snug text-text-2">{blurb}</p>
      </CardContent>
    </Card>
  );
}
