import type { ResolvedEventHeader } from "../../model";

const heroClass =
  "relative mx-[calc(-1*var(--tpl-card-pad))] mt-[calc(-1*var(--tpl-card-pad))] mb-[calc(var(--tpl-card-pad)-var(--tpl-flow-gap))] flex aspect-[16/7] items-center justify-center border-[color:var(--tpl-border)] border-b font-mono text-[13px] uppercase tracking-normal";

export const EventHeader = ({ node }: { node: ResolvedEventHeader }) => {
  if (node.bannerImage) {
    return (
      <div className={heroClass} style={{ color: node.textColor }}>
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
  return (
    <div
      className={heroClass}
      style={{
        backgroundColor: node.backgroundColor,
        backgroundImage:
          "repeating-linear-gradient(135deg, transparent 0 16px, rgba(0, 0, 0, 0.022) 16px 17px), linear-gradient(120deg, color-mix(in srgb, var(--tpl-accent) 16%, #f2f0ec), #eae7f2 72%)",
        color: node.textColor,
      }}
    >
      <span>Event artwork - 1560 × 680</span>
    </div>
  );
};
