import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import type { ComponentPropsWithoutRef, FormEvent, ReactNode } from "react";
import { useEffect, useRef } from "react";
import {
  type FieldValues,
  FormProvider,
  type SubmitErrorHandler,
  type UseFormReturn,
} from "react-hook-form";
import { type CustomFormError, useFormErrorHandlers } from "@/lib/form-errors";

/**
 * Shape of the root form error this wrapper renders. Writes always happen via
 * `applyAppErrorToForm` (lib/form-errors.ts) which sets a full `CustomFormError`,
 * so we treat the read as the same shape.
 */
type RootFormError = CustomFormError;

type Props<TValues extends FieldValues> = {
  form: UseFormReturn<TValues>;
  onSubmit: (values: TValues) => Promise<unknown>;
  onInvalid?: SubmitErrorHandler<TValues> | undefined;
  children: ReactNode;
} & Omit<ComponentPropsWithoutRef<"form">, "children" | "onSubmit">;

/** Shared React Hook Form wrapper with root-alert and server-error handling. */
export const Form = <TValues extends FieldValues>({
  form,
  onSubmit,
  onInvalid,
  children,
  method = "post",
  ...attributes
}: Props<TValues>) => {
  const { handleServerErrors } = useFormErrorHandlers();
  const alertRef = useRef<HTMLDivElement>(null);
  const rootError = form.formState.errors.root as RootFormError | undefined;

  useEffect(() => {
    if (!rootError?.message) return;
    alertRef.current?.scrollIntoView({
      block: "nearest",
      behavior: "smooth",
    });
  }, [rootError?.message]);

  return (
    <FormProvider {...form}>
      <form
        method={method}
        noValidate
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.stopPropagation();
          form.clearErrors("root");
          void form.handleSubmit(
            handleServerErrors(form, onSubmit),
            onInvalid,
          )(event);
        }}
        {...attributes}
      >
        {rootError?.message && (
          <div ref={alertRef}>
            <AlertMessage tone={rootError.alertVariant}>
              {rootError.title ? (
                <span className="flex flex-col gap-1">
                  <strong className="font-semibold">{rootError.title}</strong>
                  <span>{rootError.message}</span>
                </span>
              ) : (
                rootError.message
              )}
            </AlertMessage>
          </div>
        )}
        {children}
      </form>
    </FormProvider>
  );
};
