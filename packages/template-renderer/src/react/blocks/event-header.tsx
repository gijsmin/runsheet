import type { ResolvedEventHeader } from "../../model";
import { TEMPLATE_HEADER_INSET_CLASS } from "../../presentation";
import { cx } from "../cx";

const headerShellClass = cx(
  "relative -mx-6 -mt-6 overflow-hidden border-border border-b md:-mx-12 md:-mt-12",
  TEMPLATE_HEADER_INSET_CLASS,
);

export const EventHeader = ({ node }: { node: ResolvedEventHeader }) => {
  if (node.mode === "banner" && node.bannerImage) {
    return (
      <div className={cx(headerShellClass, "aspect-16/7 bg-background")}>
        <img
          src={node.bannerImage.url}
          alt={node.bannerImage.alt ?? ""}
          className="block size-full"
          style={{
            objectFit: node.bannerImage.objectFit,
            objectPosition: node.bannerImage.position,
          }}
        />
      </div>
    );
  }
  const meta = [node.location, node.date].filter(Boolean).join(" · ");
  return (
    <div
      className={cx(
        headerShellClass,
        "flex min-h-32 items-end px-7 py-7 md:min-h-44 md:px-12 md:py-8",
      )}
      style={{
        backgroundColor: node.backgroundColor,
        color: node.textColor,
      }}
    >
      <div className="max-w-xl">
        <p className="m-0 text-balance font-semibold text-3xl leading-none tracking-normal md:text-4xl">
          {node.title}
        </p>
        {meta ? (
          <p className="m-0 mt-3 text-sm leading-normal opacity-75 md:text-base">
            {meta}
          </p>
        ) : null}
      </div>
    </div>
  );
};
