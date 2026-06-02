import { useTranslation } from "@runsheet/i18n";
import {
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@runsheet/ui/components/ui/field";
import { errorList } from "../field-control-utils";
import type { FieldControlProps } from "../types";

export type FieldVariantProps = {
  controlId: string;
  field: FieldControlProps["field"];
  value: FieldControlProps["value"];
  error: string | undefined;
  invalid: boolean;
  disabled: boolean;
};

export const FieldLabelWithRequiredState = ({
  field,
  htmlFor,
}: {
  field: FieldControlProps["field"];
  htmlFor: string;
}) => {
  const t = useTranslation();
  return (
    <FieldLabel htmlFor={htmlFor}>
      {field.label}
      {field.required ? (
        <span className="ml-1 text-destructive">*</span>
      ) : (
        <span className="ml-1 text-text-3 text-xs">
          {t("attendees.fields.optional")}
        </span>
      )}
    </FieldLabel>
  );
};

export const FieldDescriptionAndError = ({
  description,
  error,
}: {
  description: string | null | undefined;
  error: string | undefined;
}) => (
  <>
    {description ? <FieldDescription>{description}</FieldDescription> : null}
    <FieldError errors={errorList(error)} />
  </>
);
