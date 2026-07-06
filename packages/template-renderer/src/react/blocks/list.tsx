import type { ReactNode } from "react";
import { cx } from "../cx";

export const ListBlock = ({
  ordered,
  children,
}: {
  ordered: boolean;
  children: ReactNode;
}) => {
  const className =
    "m-0 flex max-w-prose flex-col gap-2 pl-6 text-base text-foreground leading-normal marker:text-muted-foreground";
  return ordered ? (
    <ol className={cx(className, "list-decimal")}>{children}</ol>
  ) : (
    <ul className={cx(className, "list-disc")}>{children}</ul>
  );
};
