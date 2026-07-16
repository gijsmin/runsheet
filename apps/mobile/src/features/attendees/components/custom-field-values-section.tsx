import { LabelValueRow } from "@/ui/label-value-row";
import { Section } from "@/ui/section";
import type { StoredCustomField } from "../attendee.types";

type CustomFieldValuesSectionProps = {
  customFields: readonly StoredCustomField[];
  values: ReadonlyMap<string, unknown>;
  /** Fields with an unresolved changed-elsewhere conflict — amber flagged. */
  flaggedFieldIds?: ReadonlySet<string>;
  /** Opens the resolve sheet for a flagged field's "Review" link. */
  onReviewField?: (customFieldId: string) => void;
};

const displayValue = (value: unknown): string => {
  if (value === null || value === undefined) return "—";
  if (Array.isArray(value)) return value.map(String).join(" · ");
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
};

/** Read-only custom field values, ordered by the guestlist's definitions. */
export const CustomFieldValuesSection = ({
  customFields,
  values,
  flaggedFieldIds,
  onReviewField,
}: CustomFieldValuesSectionProps) => {
  const active = customFields
    .filter((field) => field.status === "ACTIVE")
    .sort((a, b) => a.sortOrder - b.sortOrder);
  if (active.length === 0) return null;

  return (
    <Section title="Guestlist">
      {active.map((field, index) => (
        <LabelValueRow
          flagged={flaggedFieldIds?.has(field.id) ?? false}
          key={field.id}
          label={field.label}
          {...(onReviewField && (flaggedFieldIds?.has(field.id) ?? false)
            ? { onReview: () => onReviewField(field.id) }
            : {})}
          separator={index < active.length - 1}
          value={displayValue(values.get(field.id))}
        />
      ))}
    </Section>
  );
};
