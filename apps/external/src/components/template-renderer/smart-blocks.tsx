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
    <dl className="text-[15px]" style={{ color: "var(--tpl-text)" }}>
      {node.rows.map((row, index) => (
        <div
          key={index}
          className="flex flex-col gap-0.5 border-b py-2.5 last:border-b-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
          style={borderStyle}
        >
          <dt className="font-normal">{row.label}</dt>
          <dd className="font-medium sm:text-right">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
};

export const AssignedItems = ({ node }: { node: ResolvedAssignedItems }) => {
  if (node.groups.length === 0) return null;
  return (
    <div className="text-[15px]" style={{ color: "var(--tpl-text)" }}>
      {node.groups.map((group, groupIndex) => (
        <div
          key={groupIndex}
          className="mt-5 border-t pt-5 first:mt-0 first:border-t-0 first:pt-0"
          style={borderStyle}
        >
          <h4 className="mb-2 font-semibold">{group.label}</h4>
          <ul className="space-y-1.5">
            {group.items.map((item, itemIndex) => (
              <li key={itemIndex} className="flex gap-3">
                <span className="w-9 shrink-0 font-medium tabular-nums">
                  {item.quantity} &times;
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{item.name}</div>
                  {item.note ? (
                    <div className="text-sm leading-6">{item.note}</div>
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
