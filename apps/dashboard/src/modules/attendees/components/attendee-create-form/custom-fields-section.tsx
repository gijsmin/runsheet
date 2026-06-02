import { useTranslation } from "@runsheet/i18n";
import { AttendeeCreateSection } from "@/modules/attendees/components/attendee-create-form/section";
import type { CreateAttendeeFieldErrors } from "@/modules/attendees/components/attendee-create-form/types";
import { AttendeeFieldEditor } from "@/modules/attendees/components/attendee-field-editor";
import type {
  buildFieldValueState,
  fieldValueReducer,
  getActiveCustomFields,
} from "@/modules/attendees/lib/attendee-form-model";

export const AttendeeCreateCustomFieldsSection = ({
  activeFields,
  disabled,
  errors,
  selectedGuestlistId,
  values,
  dispatch,
}: {
  activeFields: ReturnType<typeof getActiveCustomFields>;
  disabled: boolean;
  errors: CreateAttendeeFieldErrors;
  selectedGuestlistId: string;
  values: ReturnType<typeof buildFieldValueState>;
  dispatch: React.Dispatch<Parameters<typeof fieldValueReducer>[1]>;
}) => {
  const t = useTranslation();
  return selectedGuestlistId.length > 0 ? (
    <AttendeeCreateSection title={t("attendees.form.customFieldsTitle")}>
      <AttendeeFieldEditor
        fields={activeFields}
        values={values}
        errors={errors}
        disabled={disabled}
        dispatch={dispatch}
      />
    </AttendeeCreateSection>
  ) : (
    <p className="text-text-3 text-xs">
      {t("attendees.fields.selectGuestlistFirst")}
    </p>
  );
};
