import type { ResolvedAssignedItems, ResolvedAttendeeDetails } from "./model";
import { borderStyle } from "./node-utils";

// --- smart blocks (normal text color only; hierarchy from weight + border) --

export const AttendeeDetails = ({
  node,
}: {
  node: ResolvedAttendeeDetails;
}) => {
  if (node.rows.length === 0) return null;
  return (
    <dl style={{ color: "var(--tpl-text)" }}>
      {node.rows.map((row, index) => (
        <div
          key={index}
          className="flex flex-col gap-0.5 border-t py-2 first:border-t-0 sm:grid sm:grid-cols-[168px_1fr] sm:items-baseline sm:gap-[18px]"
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
  );
};

export const AssignedItems = ({ node }: { node: ResolvedAssignedItems }) => {
  if (node.groups.length === 0) return null;
  return (
    <div className="mt-3.5 space-y-5" style={{ color: "var(--tpl-text)" }}>
      {node.groups.map((group, groupIndex) => (
        <div key={groupIndex}>
          <h4
            className="border-b pb-2 text-[13px] font-semibold"
            style={borderStyle}
          >
            {group.label}
          </h4>
          <ul className="mt-2.5 space-y-1.5">
            {group.items.map((item, itemIndex) => (
              <li key={itemIndex} className="flex items-baseline gap-1.5">
                <span className="shrink-0 text-[15px] tabular-nums">
                  {item.quantity} &times;
                </span>
                <div className="min-w-0 flex-1 text-[15px]">
                  <div>{item.name}</div>
                  {item.note ? (
                    <div
                      className="mt-px text-[14px] leading-[1.55]"
                      style={{ color: "var(--tpl-muted)" }}
                    >
                      {item.note}
                    </div>
                  ) : null}
                  {item.status ? (
                    <div className="mt-0.5 text-xs font-medium uppercase tracking-wide">
                      {item.status}
                    </div>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
};
