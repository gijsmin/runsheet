import { buttonVariants } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import { Link, type LinkProps } from "@tanstack/react-router";

type ButtonLinkProps = LinkProps & {
  variant?: "default" | "outline" | undefined;
  size?: "sm" | "lg" | undefined;
  className?: string | undefined;
};

/** TanStack Router link styled with the shared shadcn button variants. */
export const ButtonLink = ({
  className,
  variant = "default",
  size = "lg",
  ...props
}: ButtonLinkProps) => (
  <Link
    className={cn(buttonVariants({ variant, size }), className)}
    {...props}
  />
);
