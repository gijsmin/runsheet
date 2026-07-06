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
    "m-0 flex max-w-[66ch] flex-col gap-2 pl-[22px] text-[15.5px] text-[color:var(--tpl-text)] leading-[1.55] marker:text-[color:var(--tpl-faint)]";
  return ordered ? (
    <ol className={cx(className, "list-decimal")}>{children}</ol>
  ) : (
    <ul className={cx(className, "list-disc")}>{children}</ul>
  );
};
