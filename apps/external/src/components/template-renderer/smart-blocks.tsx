import type { ResolvedAttendeeDetails } from "./model";
import {
  isAssignedItemsDetailRow,
  parseAssignedItemGroups,
} from "./node-utils";

export const AttendeeDetails = ({
  node,
}: {
  node: ResolvedAttendeeDetails;
}) => {
  if (node.rows.length === 0) return null;

  return (
    <section className="tpl-details" id="details">
      {node.heading ? (
        <h2 className="tpl-title tpl-title-flush">{node.heading}</h2>
      ) : null}
      <dl className="tpl-details-list" data-density={node.density}>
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
      className={
        groups.length > 0 ? "tpl-detail-row is-rich" : "tpl-detail-row"
      }
    >
      <dt>{label}</dt>
      <dd>
        {groups.length > 0 ? (
          <div className="tpl-assigned">
            {groups.map((group) => (
              <div className="tpl-assigned-group" key={group.label}>
                <div className="tpl-assigned-date">{group.label}</div>
                {group.items.map((item) => (
                  <div
                    className="tpl-assigned-line"
                    key={`${group.label}-${item.quantity}-${item.name}`}
                  >
                    <span className="tpl-assigned-qty">{item.quantity}</span>
                    <span className="tpl-assigned-name">{item.name}</span>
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
