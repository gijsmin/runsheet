import type { ResolvedAttendeeDetails } from "../../model";
import {
  isAssignedItemsDetailRow,
  parseAssignedItemGroups,
} from "../../presentation";
import { cx } from "../cx";

const titleClass =
  "m-0 font-semibold text-lg text-foreground leading-snug tracking-normal";

export const AttendeeDetails = ({
  node,
}: {
  node: ResolvedAttendeeDetails;
}) => {
  if (node.rows.length === 0) return null;

  return (
    <section id="details">
      {node.heading ? <h2 className={titleClass}>{node.heading}</h2> : null}
      <dl className="mt-5">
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
        "grid grid-cols-1 border-t border-border py-3 first:border-t-0 first:pt-0 md:grid-cols-[190px_1fr] md:items-baseline md:gap-5 md:py-3.5 md:first:pt-0",
        groups.length > 0 ? "gap-4 md:items-start" : "gap-2",
      )}
    >
      <dt className="m-0 pt-0.5 font-mono font-medium text-muted-foreground text-xs uppercase tracking-widest">
        {label}
      </dt>
      <dd
        className={cx(
          "m-0 min-w-0 break-words font-medium text-base text-foreground leading-relaxed",
          groups.length > 0 && "md:pt-1",
        )}
      >
        {groups.length > 0 ? (
          <div className="flex flex-col gap-4">
            {groups.map((group) => (
              <div className="flex flex-col gap-1.5" key={group.label}>
                <div className="font-semibold text-muted-foreground text-xs tracking-normal">
                  {group.label}
                </div>
                {group.items.map((item) => (
                  <div
                    className="flex items-baseline gap-2.5"
                    key={`${group.label}-${item.quantity}-${item.name}`}
                  >
                    <span className="min-w-8 font-mono font-normal tabular-nums">
                      {item.quantity}
                    </span>
                    <span className="font-medium">{item.name}</span>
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
