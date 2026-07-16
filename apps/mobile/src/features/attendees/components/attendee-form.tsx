import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  AccessibilityInfo,
  StyleSheet,
  type TextInput,
  View,
} from "react-native";
import { isEventDateToday } from "@/features/events/lib/event-date-context";
import { useTheme } from "@/theme/theme-provider";
import { Dialog } from "@/ui/dialog";
import { FormField } from "@/ui/form-field";
import { haptic } from "@/ui/haptics";
import { Icon } from "@/ui/icon";
import { ListRow } from "@/ui/list-row";
import { Section } from "@/ui/section";
import { SelectField } from "@/ui/select-field";
import { AppText } from "@/ui/text";
import { TextField } from "@/ui/text-field";
import type { StoredCustomField } from "../attendee.types";
import type { EventDateRow } from "../hooks/use-attendee-detail";
import {
  type AttendeeFormErrors,
  type AttendeeFormValues,
  type ValidatedAttendeeForm,
  validateAttendeeForm,
} from "../lib/attendee-form-model";
import { formatEventDate } from "../lib/format-event-date";
import { diffGuestlistFieldCarryover } from "../lib/guestlist-carryover";
import { CustomFieldInput } from "./custom-field-input";
import { GuestlistMarker } from "./guestlist-marker";

type GuestlistOption = {
  id: string;
  name: string;
  color: string | null;
  customFields: readonly StoredCustomField[];
};

type AttendeeFormProps = {
  guestlists: readonly GuestlistOption[];
  dates: readonly EventDateRow[];
  timezone: string;
  initialValues: AttendeeFormValues;
  /** Server-issued id shown read-only; absent while creating ("Auto-generated"). */
  displayId?: string | null;
  onSubmit: (values: ValidatedAttendeeForm) => void;
  onDirtyChange?: (dirty: boolean) => void;
};

export type AttendeeFormHandle = { submit: () => void };

type PendingSwitch = {
  targetId: string;
  nextValues: Record<string, unknown>;
  dropped: string[];
};

/**
 * Shared create/edit form. Operational fields only — name, email, guestlist,
 * event dates, and the guestlist's custom fields. Validation reuses the server
 * rules from @runsheet/validation and works fully offline. Submit is exposed
 * via ref so the route can drive it from a sticky action bar.
 */
export const AttendeeForm = forwardRef<AttendeeFormHandle, AttendeeFormProps>(
  (
    {
      guestlists,
      dates,
      timezone,
      initialValues,
      displayId,
      onSubmit,
      onDirtyChange,
    },
    ref,
  ) => {
    const { theme } = useTheme();
    const [values, setValues] = useState<AttendeeFormValues>(initialValues);
    const [errors, setErrors] = useState<AttendeeFormErrors>({});
    const [pendingSwitch, setPendingSwitch] = useState<PendingSwitch | null>(
      null,
    );
    const initialValuesRef = useRef(initialValues);
    const nameRef = useRef<TextInput>(null);
    const emailRef = useRef<TextInput>(null);
    // Definition-version pinning: snapshot the guestlists once loaded, so a
    // sync that changes definitions mid-edit can't silently reshape the form.
    const pinnedRef = useRef<readonly GuestlistOption[] | null>(null);
    if (pinnedRef.current === null && guestlists.length > 0) {
      pinnedRef.current = guestlists;
    }
    const effectiveGuestlists = pinnedRef.current ?? guestlists;
    // Values entered per guestlist this session, so switching back restores them.
    const stashRef = useRef<Record<string, Record<string, unknown>>>({});

    useEffect(() => {
      onDirtyChange?.(
        JSON.stringify(values) !== JSON.stringify(initialValuesRef.current),
      );
    }, [values, onDirtyChange]);

    const activeGuestlist =
      effectiveGuestlists.find(
        (guestlist) => guestlist.id === values.guestlistId,
      ) ?? null;
    const customFields = activeGuestlist?.customFields ?? [];

    const applySwitch = (
      targetId: string,
      nextValues: Record<string, unknown>,
    ) => {
      setValues((prev) => ({
        ...prev,
        guestlistId: targetId,
        customFieldValues: nextValues,
      }));
    };

    const selectGuestlist = (targetId: string) => {
      if (targetId === values.guestlistId) return;
      const toFields =
        effectiveGuestlists.find((guestlist) => guestlist.id === targetId)
          ?.customFields ?? [];
      const { carried, dropped } = diffGuestlistFieldCarryover(
        activeGuestlist?.customFields ?? [],
        toFields,
        values.customFieldValues,
      );
      if (values.guestlistId) {
        stashRef.current[values.guestlistId] = values.customFieldValues;
      }
      const nextValues = { ...carried, ...(stashRef.current[targetId] ?? {}) };
      if (dropped.length > 0) {
        setPendingSwitch({ targetId, nextValues, dropped });
      } else {
        applySwitch(targetId, nextValues);
      }
    };

    const submit = () => {
      const result = validateAttendeeForm({
        values,
        customFields,
        eventDateCount: dates.length,
      });
      if (!result.ok) {
        setErrors(result.errors);
        haptic.error();
        const firstError =
          result.errors.name ??
          result.errors.email ??
          result.errors.guestlistId ??
          result.errors.eventDateIds ??
          Object.values(result.errors.customFields ?? {})[0];
        if (firstError) {
          AccessibilityInfo.announceForAccessibility(
            `Please check: ${firstError}`,
          );
        }
        if (result.errors.name) nameRef.current?.focus();
        else if (result.errors.email) emailRef.current?.focus();
        return;
      }
      setErrors({});
      onSubmit(result.values);
    };

    useImperativeHandle(ref, () => ({ submit }));

    const activeCustomFields = customFields
      .filter((definition) => definition.status === "ACTIVE")
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const now = new Date();

    return (
      <View>
        <Section compact title="Identity">
          <FormField error={errors.name} inline label="Name" separator>
            <TextField
              ref={nameRef}
              accessibilityLabel="Name, required"
              invalid={Boolean(errors.name)}
              onChangeText={(name) => setValues((prev) => ({ ...prev, name }))}
              onSubmitEditing={() => emailRef.current?.focus()}
              placeholder="Full name"
              plain
              returnKeyType="next"
              value={values.name}
            />
          </FormField>

          {displayId ? (
            <FormField inline label="Display ID" separator>
              <AppText variant="input">{displayId}</AppText>
            </FormField>
          ) : null}

          <FormField error={errors.email} inline label="Email">
            <TextField
              ref={emailRef}
              accessibilityLabel="Email"
              autoCapitalize="none"
              autoComplete="email"
              invalid={Boolean(errors.email)}
              keyboardType="email-address"
              onChangeText={(email) =>
                setValues((prev) => ({ ...prev, email }))
              }
              placeholder="name@example.com"
              plain
              returnKeyType="done"
              value={values.email}
            />
          </FormField>
        </Section>

        <Section compact title="Guestlist">
          <FormField error={errors.guestlistId} inline label="Guestlist">
            <SelectField
              accessibilityLabel="Guestlist, required"
              invalid={Boolean(errors.guestlistId)}
              mode="single"
              onChange={selectGuestlist}
              options={effectiveGuestlists.map((guestlist) => ({
                value: guestlist.id,
                label: guestlist.name,
                marker: (
                  <GuestlistMarker
                    color={guestlist.color}
                    guestlistId={guestlist.id}
                  />
                ),
              }))}
              placeholder="Select guestlist"
              plain
              title="Guestlist"
              value={values.guestlistId}
            />
          </FormField>
        </Section>

        {activeCustomFields.length > 0 ? (
          <Section compact title="Guestlist details">
            {activeCustomFields.map((definition, index) => (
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
                separator={index < activeCustomFields.length - 1}
                value={values.customFieldValues[definition.id]}
              />
            ))}
          </Section>
        ) : null}

        {dates.length > 1 ? (
          <Section compact title="Event dates">
            {dates.map((date, index) => {
              const selected = values.eventDateIds.includes(date.id);
              const day = formatEventDate(date.startsAt, timezone);
              const dateIsToday = isEventDateToday(date, timezone, now);
              return (
                <ListRow
                  accessibilityLabel={`${date.name ?? day}, ${day}${dateIsToday ? ", today" : ""}`}
                  accessibilityRole="checkbox"
                  key={date.id}
                  onPress={() =>
                    setValues((prev) => ({
                      ...prev,
                      eventDateIds: selected
                        ? prev.eventDateIds.filter((id) => id !== date.id)
                        : [...prev.eventDateIds, date.id],
                    }))
                  }
                  right={
                    selected ? (
                      <Icon color={theme.colors.accentText} name="checkmark" />
                    ) : undefined
                  }
                  separator={index < dates.length - 1}
                  subtitle={
                    <>
                      {day}
                      {dateIsToday ? (
                        <AppText color="accentText" variant="listSecondary">
                          {" · Today"}
                        </AppText>
                      ) : null}
                    </>
                  }
                  title={date.name ?? day}
                />
              );
            })}
            {errors.eventDateIds ? (
              <AppText
                accessibilityLiveRegion="polite"
                color="destructive"
                style={styles.datesError}
                variant="caption"
              >
                {errors.eventDateIds}
              </AppText>
            ) : null}
          </Section>
        ) : null}

        <Dialog
          actions={[
            {
              label: "Change guestlist",
              onPress: () => {
                if (pendingSwitch) {
                  applySwitch(pendingSwitch.targetId, pendingSwitch.nextValues);
                }
                setPendingSwitch(null);
              },
              variant: "destructive",
            },
            {
              label: "Keep editing",
              onPress: () => setPendingSwitch(null),
              variant: "secondary",
            },
          ]}
          {...(pendingSwitch
            ? {
                message: `These answers don’t apply to the new guestlist and will be cleared: ${pendingSwitch.dropped.join(", ")}.`,
              }
            : {})}
          onDismiss={() => setPendingSwitch(null)}
          title="Change guestlist?"
          visible={pendingSwitch !== null}
        />
      </View>
    );
  },
);

AttendeeForm.displayName = "AttendeeForm";

const styles = StyleSheet.create({
  datesError: { paddingBottom: 10 },
});
