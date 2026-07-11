import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { RunsheetButton } from "@/ui/runsheet-button";
import { RunsheetFormField } from "@/ui/runsheet-form-field";
import { RunsheetTextField } from "@/ui/runsheet-text-field";
import type { StoredCustomField } from "../attendee.types";
import type { EventDateRow } from "../hooks/use-attendee-detail";
import {
  type AttendeeFormErrors,
  type AttendeeFormValues,
  type ValidatedAttendeeForm,
  validateAttendeeForm,
} from "../lib/attendee-form-model";
import { formatEventDate } from "../lib/format-event-date";
import { CustomFieldInput } from "./custom-field-input";

type GuestlistOption = {
  id: string;
  name: string;
  customFields: readonly StoredCustomField[];
};

type AttendeeFormProps = {
  guestlists: readonly GuestlistOption[];
  dates: readonly EventDateRow[];
  timezone: string;
  initialValues: AttendeeFormValues;
  submitLabel: string;
  onSubmit: (values: ValidatedAttendeeForm) => void;
};

type SelectableChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

const SelectableChip = ({ label, selected, onPress }: SelectableChipProps) => {
  const { theme } = useTheme();
  return (
    <Text
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: selected
            ? theme.colors.accentSubtle
            : theme.colors.subtleSurface,
          borderColor: selected ? theme.colors.accent : theme.colors.border,
          borderRadius: theme.radius.md,
          color: selected ? theme.colors.accent : theme.colors.secondaryText,
          fontSize: theme.fontSize.caption,
          fontWeight: selected ? "600" : "400",
        },
      ]}
    >
      {label}
    </Text>
  );
};

/**
 * Shared create/edit form. Operational fields only — name, email, guestlist,
 * event dates, and the guestlist's custom fields. Validation reuses the
 * server rules from @runsheet/validation; works fully offline.
 */
export const AttendeeForm = ({
  guestlists,
  dates,
  timezone,
  initialValues,
  submitLabel,
  onSubmit,
}: AttendeeFormProps) => {
  const [values, setValues] = useState<AttendeeFormValues>(initialValues);
  const [errors, setErrors] = useState<AttendeeFormErrors>({});

  const activeGuestlist =
    guestlists.find((guestlist) => guestlist.id === values.guestlistId) ?? null;
  const customFields = activeGuestlist?.customFields ?? [];

  const submit = () => {
    const result = validateAttendeeForm({
      values,
      customFields,
      eventDateCount: dates.length,
    });
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    onSubmit(result.values);
  };

  return (
    <View>
      <RunsheetFormField error={errors.name} label="Name *">
        <RunsheetTextField
          accessibilityLabel="Name"
          autoFocus
          invalid={Boolean(errors.name)}
          onChangeText={(name) => setValues((prev) => ({ ...prev, name }))}
          value={values.name}
        />
      </RunsheetFormField>

      <RunsheetFormField error={errors.email} label="Email">
        <RunsheetTextField
          accessibilityLabel="Email"
          autoCapitalize="none"
          autoComplete="email"
          invalid={Boolean(errors.email)}
          keyboardType="email-address"
          onChangeText={(email) => setValues((prev) => ({ ...prev, email }))}
          value={values.email}
        />
      </RunsheetFormField>

      <RunsheetFormField error={errors.guestlistId} label="Guestlist *">
        <View style={styles.chips}>
          {guestlists.map((guestlist) => (
            <SelectableChip
              key={guestlist.id}
              label={guestlist.name}
              onPress={() =>
                setValues((prev) => ({ ...prev, guestlistId: guestlist.id }))
              }
              selected={values.guestlistId === guestlist.id}
            />
          ))}
        </View>
      </RunsheetFormField>

      {dates.length > 1 ? (
        <RunsheetFormField error={errors.eventDateIds} label="Event dates *">
          <View style={styles.chips}>
            {dates.map((date) => {
              const selected = values.eventDateIds.includes(date.id);
              return (
                <SelectableChip
                  key={date.id}
                  label={date.name ?? formatEventDate(date.startsAt, timezone)}
                  onPress={() =>
                    setValues((prev) => ({
                      ...prev,
                      eventDateIds: selected
                        ? prev.eventDateIds.filter((id) => id !== date.id)
                        : [...prev.eventDateIds, date.id],
                    }))
                  }
                  selected={selected}
                />
              );
            })}
          </View>
        </RunsheetFormField>
      ) : null}

      {customFields
        .filter((definition) => definition.status === "ACTIVE")
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((definition) => (
          <CustomFieldInput
            definition={definition}
            error={errors.customFields?.[definition.id]}
            key={definition.id}
            onChange={(value) =>
              setValues((prev) => ({
                ...prev,
                customFieldValues: {
                  ...prev.customFieldValues,
                  [definition.id]: value,
                },
              }))
            }
            value={values.customFieldValues[definition.id]}
          />
        ))}

      <RunsheetButton label={submitLabel} onPress={submit} />
    </View>
  );
};

const styles = StyleSheet.create({
  chip: {
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
