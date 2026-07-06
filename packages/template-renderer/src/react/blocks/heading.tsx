import type { ResolvedHeading } from "../../model";
import { renderInline } from "../inline";

const titleClass =
  "m-0 text-[19px] font-[650] leading-[1.3] tracking-normal text-[color:var(--tpl-text)] min-[781px]:mt-5";

export const isPageTitle = (node: ResolvedHeading): boolean =>
  node.level === 2 && node.content.some((part) => part.variable === true);

export const Heading = ({
  node,
  compact = false,
}: {
  node: ResolvedHeading;
  compact?: boolean;
}) =>
  compact ? (
    <h3 className="m-0 text-[14px] font-semibold leading-[1.35] tracking-normal text-[color:var(--tpl-text)]">
      {renderInline(node.content, { inHeading: true })}
    </h3>
  ) : isPageTitle(node) ? (
    <h1 className="m-0 text-balance text-[25px] text-[color:var(--tpl-text)] font-[650] leading-[1.14] tracking-normal min-[781px]:text-[34px]">
      {renderInline(node.content, { inHeading: true })}
    </h1>
  ) : (
    <h2 className={titleClass}>
      {renderInline(node.content, { inHeading: true })}
    </h2>
  );
