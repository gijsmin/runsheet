import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  Text,
  type TextInput,
  View,
} from "react-native";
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
  onDirtyChange?: (dirty: boolean) => void;
};

type SelectableChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  role: "checkbox" | "radio";
};

const SelectableChip = ({
  label,
  selected,
  onPress,
  role,
}: SelectableChipProps) => {
  const { theme } = useTheme();
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole={role}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: selected
            ? theme.colors.accentSubtle
            : theme.colors.subtleSurface,
          borderColor: selected ? theme.colors.accent : theme.colors.border,
          borderRadius: theme.radius.md,
        },
      ]}
    >
      <Text
        style={{
          color: selected
            ? theme.colors.accentText
            : theme.colors.secondaryText,
          fontSize: theme.fontSize.caption,
          fontWeight: selected ? "600" : "400",
        }}
      >
        {label}
      </Text>
    </Pressable>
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
  onDirtyChange,
}: AttendeeFormProps) => {
  const [values, setValues] = useState<AttendeeFormValues>(initialValues);
  const [errors, setErrors] = useState<AttendeeFormErrors>({});
  const initialValuesRef = useRef(initialValues);
  const nameRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);

  useEffect(() => {
    onDirtyChange?.(
      JSON.stringify(values) !== JSON.stringify(initialValuesRef.current),
    );
  }, [values, onDirtyChange]);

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
      const firstError =
        result.errors.name ??
        result.errors.email ??
        result.errors.guestlistId ??
        result.errors.eventDateIds ??
        Object.values(result.errors.customFields ?? {})[0];
      if (firstError) {
        AccessibilityInfo.announceForAccessibility(`Form error: ${firstError}`);
      }
      if (result.errors.name) nameRef.current?.focus();
      else if (result.errors.email) emailRef.current?.focus();
      return;
    }
    setErrors({});
    onSubmit(result.values);
  };

  return (
    <View>
      <RunsheetFormField error={errors.name} label="Name *">
        <RunsheetTextField
          ref={nameRef}
          accessibilityLabel="Name"
          autoFocus
          invalid={Boolean(errors.name)}
          onChangeText={(name) => setValues((prev) => ({ ...prev, name }))}
          onSubmitEditing={() => emailRef.current?.focus()}
          returnKeyType="next"
          value={values.name}
        />
      </RunsheetFormField>

      <RunsheetFormField error={errors.email} label="Email">
        <RunsheetTextField
          ref={emailRef}
          accessibilityLabel="Email"
          autoCapitalize="none"
          autoComplete="email"
          invalid={Boolean(errors.email)}
          keyboardType="email-address"
          onChangeText={(email) => setValues((prev) => ({ ...prev, email }))}
          returnKeyType="done"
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
              role="radio"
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
                  role="checkbox"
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
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: "center",
    minHeight: 44,
    overflow: "hidden",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
