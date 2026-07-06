import type { ResolvedAttendeeDetails } from "../../model";
import {
  isAssignedItemsDetailRow,
  parseAssignedItemGroups,
} from "../../presentation";
import { cx } from "../cx";

const titleClass =
  "m-0 text-[19px] font-[650] leading-[1.3] tracking-normal text-[color:var(--tpl-text)]";

export const AttendeeDetails = ({
  node,
}: {
  node: ResolvedAttendeeDetails;
}) => {
  if (node.rows.length === 0) return null;

  return (
    <section id="details">
      {node.heading ? <h2 className={titleClass}>{node.heading}</h2> : null}
      <dl className="mt-4">
        {node.rows.map((row, index) => (
          <AttendeeDetailsRow
            key={index}
            label={row.label}
            value={row.value}
            valueKind={row.valueKind}
          />
        ))}
      </dl>
    </section>
  );
};

const AttendeeDetailsRow = ({
  label,
  valueKind,
  value,
}: {
  label: string;
  valueKind?: ResolvedAttendeeDetails["rows"][number]["valueKind"];
  value: string;
}) => {
  const groups = isAssignedItemsDetailRow({ label, valueKind })
    ? parseAssignedItemGroups(value)
    : [];
  return (
    <div
      className={cx(
        "grid grid-cols-1 gap-[5px] border-[color:var(--tpl-border)] border-t py-3 first:border-t-0 min-[781px]:grid-cols-[150px_1fr] min-[781px]:items-baseline min-[781px]:gap-5 min-[781px]:py-[13px]",
        groups.length > 0 && "min-[781px]:items-start",
      )}
    >
      <dt className="m-0 font-mono font-medium text-[13px] text-[color:var(--tpl-muted)] tracking-normal">
        {label}
      </dt>
      <dd className="m-0 text-[15px] text-[color:var(--tpl-text)] font-[550] leading-[1.5] [overflow-wrap:anywhere]">
        {groups.length > 0 ? (
          <div className="flex flex-col gap-4">
            {groups.map((group) => (
              <div className="flex flex-col gap-1.5" key={group.label}>
                <div className="text-[12px] text-[color:var(--tpl-muted)] font-[650] tracking-normal">
                  {group.label}
                </div>
                {group.items.map((item) => (
                  <div
                    className="flex items-baseline gap-2.5"
                    key={`${group.label}-${item.quantity}-${item.name}`}
                  >
                    <span className="min-w-[30px] font-mono text-[14px] text-[color:var(--tpl-text)] font-normal tabular-nums">
                      {item.quantity}
                    </span>
                    <span className="text-[15px] text-[color:var(--tpl-text)] font-[550] leading-[1.45]">
                      {item.name}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        ) : (
          value
        )}
      </dd>
    </div>
  );
};
