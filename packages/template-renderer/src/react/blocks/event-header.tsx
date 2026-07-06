import type { ResolvedEventHeader } from "../../model";

const headerShellClass =
  "relative mx-[calc(-1*var(--tpl-card-pad))] mt-[calc(-1*var(--tpl-card-pad))] mb-2 overflow-hidden border-[color:var(--tpl-border)] border-b min-[781px]:mb-0";

export const EventHeader = ({ node }: { node: ResolvedEventHeader }) => {
  if (node.mode === "banner" && node.bannerImage) {
    return (
      <div className={`${headerShellClass} aspect-[16/7] bg-[var(--tpl-page)]`}>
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
      className={`${headerShellClass} flex min-h-32 items-end px-7 py-7 min-[781px]:min-h-44 min-[781px]:px-12 min-[781px]:py-8`}
      style={{
        backgroundColor: node.backgroundColor,
        color: node.textColor,
      }}
    >
      <div className="max-w-[34rem]">
        <p className="m-0 text-balance font-semibold text-3xl leading-none tracking-normal min-[781px]:text-4xl">
          {node.title}
        </p>
        {meta ? (
          <p className="m-0 mt-3 text-sm leading-normal opacity-75 min-[781px]:text-base">
            {meta}
          </p>
        ) : null}
      </div>
    </div>
  );
};
