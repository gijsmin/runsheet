import { cn } from "@/lib/cn";
import type { ResolvedAttendeeDetails } from "./model";
import { attendeeDetailsRowPadding, borderStyle } from "./node-utils";

// --- smart blocks (normal text color only; hierarchy from weight + border) --

export const AttendeeDetails = ({
  node,
}: {
  node: ResolvedAttendeeDetails;
}) => {
  if (node.rows.length === 0) return null;
  // Density sets the row spacing; the optional author heading sits above the list.
  // Both match the email + dashboard-preview renderers.
  const rowPadding = attendeeDetailsRowPadding(node.density);
  return (
    <div style={{ color: "var(--tpl-text)" }}>
      {node.heading ? (
        <p className="mb-2 text-[15px] font-semibold leading-[1.4]">
          {node.heading}
        </p>
      ) : null}
      <dl>
        {node.rows.map((row, index) => (
          <div
            key={index}
            className={cn(
              "flex flex-col gap-0.5 border-t first:border-t-0 sm:grid sm:grid-cols-[168px_1fr] sm:items-baseline sm:gap-[18px]",
              rowPadding,
            )}
            style={borderStyle}
          >
            <dt className="text-[13px] font-normal sm:text-[14px]">
              {row.label}
            </dt>
            <dd className="text-[15px] font-medium leading-[1.45]">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
};
