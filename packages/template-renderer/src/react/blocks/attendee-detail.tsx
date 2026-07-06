import type { ResolvedAttendeeDetails } from "../../model";
import {
  isAssignedItemsDetailRow,
  parseAssignedItemGroups,
} from "../../presentation";
import { cx } from "../cx";

const titleClass =
  "m-0 text-lg font-semibold leading-snug tracking-normal text-[color:var(--tpl-text)]";

export const AttendeeDetails = ({
  node,
}: {
  node: ResolvedAttendeeDetails;
}) => {
  if (node.rows.length === 0) return null;

  return (
    <section id="details">
      {node.heading ? <h2 className={titleClass}>{node.heading}</h2> : null}
      <dl className="mt-3">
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
        "grid grid-cols-1 gap-1.5 border-[color:var(--tpl-border)] border-t py-3 first:border-t-0 first:pt-0 min-[781px]:flex min-[781px]:items-baseline min-[781px]:gap-5 min-[781px]:py-3.5 min-[781px]:first:pt-0",
        groups.length > 0 && "min-[781px]:items-start",
      )}
    >
      <dt className="m-0 font-mono font-medium text-xs text-[color:var(--tpl-muted)] tracking-normal min-[781px]:w-36 min-[781px]:shrink-0">
        {label}
      </dt>
      <dd className="m-0 min-w-0 font-medium text-sm text-[color:var(--tpl-text)] leading-normal [overflow-wrap:anywhere]">
        {groups.length > 0 ? (
          <div className="flex flex-col gap-4">
            {groups.map((group) => (
              <div className="flex flex-col gap-1.5" key={group.label}>
                <div className="font-semibold text-xs text-[color:var(--tpl-muted)] tracking-normal">
                  {group.label}
                </div>
                {group.items.map((item) => (
                  <div
                    className="flex items-baseline gap-2.5"
                    key={`${group.label}-${item.quantity}-${item.name}`}
                  >
                    <span className="min-w-8 font-mono font-normal text-sm text-[color:var(--tpl-text)] tabular-nums">
                      {item.quantity}
                    </span>
                    <span className="font-medium text-sm text-[color:var(--tpl-text)] leading-snug">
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
