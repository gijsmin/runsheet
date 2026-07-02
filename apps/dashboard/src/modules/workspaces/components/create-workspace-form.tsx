import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@runsheet/ui/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@runsheet/ui/components/ui/input-group";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { Link, useRouter } from "@tanstack/react-router";
import { Building2Icon } from "lucide-react";
import { useEffect, useRef } from "react";
import { Controller, useForm } from "react-hook-form";
import { Form } from "@/components/form/form";
import { AppError } from "@/lib/app-error";
import { composeDescribedBy } from "@/lib/aria";
import { routes } from "@/lib/routes";
import { writeLastWorkspaceSlug } from "@/lib/storage";
import { zodResolver } from "@/lib/zod-resolver";
import { useLogout } from "@/modules/auth/api/use-logout";
import { AuthCard } from "@/modules/auth/components/auth-card";
import { AuthFooter } from "@/modules/auth/components/auth-footer";
import { AuthInputField } from "@/modules/auth/components/auth-input-field";
import { RunsheetMark } from "@/modules/auth/components/runsheet-mark";
import { useCreateWorkspace } from "@/modules/workspaces/api/use-create-workspace";
import { createWorkspaceFormSchema } from "@/modules/workspaces/lib/create-workspace-form-schema";
import { getWorkspaceSlugAfterNameChange } from "@/modules/workspaces/lib/workspace-slug-sync";

type CreateWorkspaceFormValues = {
  name: string;
  slug: string;
};

type Props = {
  hasWorkspaces: boolean;
};

/** Workspace creation form for authenticated onboarding. */
export const CreateWorkspaceForm = ({ hasWorkspaces }: Props) => {
  const t = useTranslation();
  const router = useRouter();
  const { createWorkspace, fetching } = useCreateWorkspace();
  const { logout, fetching: loggingOut } = useLogout();
  const hasManualSlugEditRef = useRef(false);
  const form = useForm<CreateWorkspaceFormValues>({
    resolver: zodResolver(createWorkspaceFormSchema(t)),
    defaultValues: { name: "", slug: "" },
    shouldFocusError: true,
  });
  const workspaceName = form.watch("name");
  const workspaceSlug = form.watch("slug");
  const {
    errors,
    isSubmitted,
    isSubmitting: formIsSubmitting,
  } = form.formState;
  const hasSlugError = errors.slug !== undefined;

  useEffect(() => {
    const nextSlug = getWorkspaceSlugAfterNameChange({
      name: workspaceName,
      currentSlug: workspaceSlug,
      hasManualSlugEdit: hasManualSlugEditRef.current,
    });

    if (nextSlug === workspaceSlug) return;
    form.setValue("slug", nextSlug, {
      shouldDirty: false,
      shouldTouch: false,
      shouldValidate: isSubmitted || hasSlugError,
    });
  }, [form, hasSlugError, isSubmitted, workspaceName, workspaceSlug]);

  const onSubmit = async (values: CreateWorkspaceFormValues) => {
    const created = await createWorkspace({
      name: values.name.trim(),
      slug: values.slug.trim(),
    });
    if (!created) {
      throw new AppError({
        code: "UNKNOWN",
        message: t("workspaces.create.errors.generic"),
      });
    }
    writeLastWorkspaceSlug(created.slug);
    router.history.push(routes.workspaceEvents(created.slug));
  };

  const isSubmitting = fetching || formIsSubmitting;

  return (
    <AuthCard dataRoute="workspaces-new" size="wide">
      <Form form={form} onSubmit={onSubmit} className="flex flex-col">
        <RunsheetMark size="md" className="mb-5 hidden sm:inline-flex" />

        <h1 className="text-2xl font-semibold leading-heading tracking-display text-foreground sm:text-heading">
          {t("workspaces.create.title")}
        </h1>
        <p className="mt-2 mb-5 text-sm leading-body text-text-3">
          {t("workspaces.create.subtitle")}
        </p>

        <FieldGroup className="gap-4">
          <AuthInputField
            control={form.control}
            name="name"
            id="workspace-name"
            label={t("workspaces.create.nameLabel")}
            icon={<Building2Icon aria-hidden="true" />}
            type="text"
            autoComplete="organization"
            placeholder={t("workspaces.create.namePlaceholder")}
          />

          <Controller
            name="slug"
            control={form.control}
            render={({ field, fieldState }) => {
              const descriptionId = "workspace-slug-description";
              const errorId = fieldState.invalid
                ? "workspace-slug-error"
                : undefined;
              const describedBy = composeDescribedBy([descriptionId, errorId]);

              return (
                <Field data-invalid={fieldState.invalid}>
                  <div className="flex items-center justify-between">
                    <FieldLabel
                      htmlFor="workspace-slug"
                      className="text-xs font-medium text-text-2"
                    >
                      {t("workspaces.create.slugLabel")}
                    </FieldLabel>
                    <span className="text-xs text-text-3">
                      {t("workspaces.create.required")}
                    </span>
                  </div>
                  <InputGroup>
                    <InputGroupAddon className="border-border-1 border-r pr-2 font-mono text-xs font-normal">
                      app.runsheet.events/
                    </InputGroupAddon>
                    <InputGroupInput
                      {...field}
                      id="workspace-slug"
                      type="text"
                      autoComplete="off"
                      placeholder={t("workspaces.create.slugPlaceholder")}
                      aria-invalid={fieldState.invalid}
                      aria-describedby={describedBy || undefined}
                      onChange={(event) => {
                        hasManualSlugEditRef.current = true;
                        field.onChange(event);
                      }}
                    />
                  </InputGroup>
                  <FieldError id={errorId} errors={[fieldState.error]} />
                  <FieldDescription id={descriptionId}>
                    {t("workspaces.create.slugHelper")}
                  </FieldDescription>
                </Field>
              );
            }}
          />
        </FieldGroup>

        <Button
          type="submit"
          variant="default"
          size="lg"
          disabled={isSubmitting}
          className="mt-4 w-full font-medium"
        >
          {isSubmitting ? (
            <>
              <Spinner data-icon="inline-start" />
              {t("workspaces.create.submitting")}
            </>
          ) : (
            t("workspaces.create.submit")
          )}
        </Button>

        <AuthFooter>
          {hasWorkspaces ? (
            <p className="text-center text-text-3">
              <Link
                to="/workspaces"
                className="font-medium text-auth-link hover:text-auth-link-hover"
              >
                {t("workspaces.create.backToPicker")}
              </Link>
            </p>
          ) : (
            <div className="text-center">
              <Button
                type="button"
                variant="link"
                size="sm"
                disabled={loggingOut}
                className="h-auto p-0 text-xs font-medium text-auth-link hover:text-auth-link-hover"
                onClick={() => void logout()}
              >
                {loggingOut
                  ? t("workspaces.create.signingOut")
                  : t("workspaces.create.signOut")}
              </Button>
            </div>
          )}
        </AuthFooter>
      </Form>
    </AuthCard>
  );
};
