import type { ResolvedHeading } from "../../model";
import { renderInline } from "../inline";

const titleClass =
  "m-0 font-semibold text-lg text-foreground leading-tight tracking-normal md:mt-5";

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
    <h3 className="m-0 font-semibold text-sm text-foreground leading-snug tracking-normal">
      {renderInline(node.content, { inHeading: true })}
    </h3>
  ) : isPageTitle(node) ? (
    <h1 className="m-0 text-balance font-semibold text-2xl text-foreground leading-tight tracking-normal md:text-4xl">
      {renderInline(node.content, { inHeading: true })}
    </h1>
  ) : (
    <h2 className={titleClass}>
      {renderInline(node.content, { inHeading: true })}
    </h2>
  );
