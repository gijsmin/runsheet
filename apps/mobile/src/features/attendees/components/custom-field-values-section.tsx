import { RunsheetListRow } from "@/ui/runsheet-list-row";
import { RunsheetSection } from "@/ui/runsheet-section";
import type { StoredCustomField } from "../attendee.types";

type CustomFieldValuesSectionProps = {
  customFields: readonly StoredCustomField[];
  values: ReadonlyMap<string, unknown>;
};

const displayValue = (value: unknown): string => {
  if (value === null || value === undefined) return "—";
  if (Array.isArray(value)) return value.map(String).join(", ");
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
};

/** Read-only custom field values, ordered by the guestlist's definitions. */
export const CustomFieldValuesSection = ({
  customFields,
  values,
}: CustomFieldValuesSectionProps) => {
  const active = customFields
    .filter((field) => field.status === "ACTIVE")
    .sort((a, b) => a.sortOrder - b.sortOrder);
  if (active.length === 0) return null;

  return (
    <RunsheetSection title="Details">
      {active.map((field, index) => (
        <RunsheetListRow
          key={field.id}
          separator={index < active.length - 1}
          subtitle={displayValue(values.get(field.id))}
          title={field.label}
        />
      ))}
    </RunsheetSection>
  );
};
