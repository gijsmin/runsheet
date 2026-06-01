import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { cn } from "@runsheet/ui/lib/utils";
import { Form } from "@/components/form/form";
import { useViewer } from "@/modules/account/api/use-viewer";
import { AvatarControl } from "@/modules/account/components/avatar-control";
import { EmailField } from "@/modules/account/components/email-field";
import { LanguageField } from "@/modules/account/components/language-field";
import { NameFields } from "@/modules/account/components/name-fields";
import { TimezoneField } from "@/modules/account/components/timezone-field";
import { useProfileForm } from "@/modules/account/hooks/use-profile-form";

/**
 * Profile tab: avatar, name fields, editable email, language, and
 * timezone. Single explicit Save flow — the dirty footer is only visible
 * when `form.formState.isDirty` is true.
 */
export const ProfileTab = () => {
  const t = useTranslation();
  const { viewer } = useViewer();

  if (!viewer) return null;

  return <ProfileTabInner key={viewer.id} viewer={viewer} t={t} />;
};

const ProfileTabInner = ({
  viewer,
  t,
}: {
  viewer: NonNullable<ReturnType<typeof useViewer>["viewer"]>;
  t: ReturnType<typeof useTranslation>;
}) => {
  const { cancel, form, isSubmitting, onSubmit } = useProfileForm(viewer);
  const isDirty = form.formState.isDirty;

  return (
    <section
      aria-labelledby="account-profile-heading"
      className="flex min-h-full flex-col px-7 pt-6"
    >
      <header className="space-y-1">
        <h2
          id="account-profile-heading"
          className="text-heading font-semibold leading-7 tracking-tight text-foreground"
        >
          {t("account.tabs.profile.label")}
        </h2>
        <p className="text-xs leading-5 text-text-3">
          {t("account.profile.subtitle")}
        </p>
      </header>

      <div className="mt-7">
        <AvatarControl viewer={viewer} />
      </div>

      <Form
        form={form}
        onSubmit={onSubmit}
        className="mt-7 flex flex-1 flex-col"
      >
        <div className="space-y-5">
          <NameFields form={form} />
          <EmailField form={form} viewer={viewer} />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <LanguageField form={form} />
            <TimezoneField form={form} />
          </div>
        </div>

        <div className="flex-1 pb-6" aria-hidden="true" />

        <div
          aria-hidden={!isDirty}
          inert={!isDirty || undefined}
          className={cn(
            "sticky bottom-0 -mx-7 overflow-hidden transition-[max-height] duration-200 ease-[cubic-bezier(0.32,0.72,0.34,1)]",
            isDirty ? "max-h-20" : "pointer-events-none max-h-0",
          )}
        >
          <div
            role="region"
            aria-label={t("account.profile.unsavedChanges")}
            className={cn(
              "flex items-center gap-3 border-t border-border-1 bg-popover px-7 py-3 transition-transform duration-200 ease-[cubic-bezier(0.32,0.72,0.34,1)]",
              isDirty ? "translate-y-0" : "translate-y-full",
            )}
          >
            <span className="text-xxs text-text-3">
              {t("account.profile.unsavedChanges")}
            </span>
            <div className="ml-auto flex gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isSubmitting}
                onClick={cancel}
              >
                {t("account.profile.cancelChanges")}
              </Button>
              <Button type="submit" size="sm" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Spinner data-icon="inline-start" />
                    {t("account.profile.saving")}
                  </>
                ) : (
                  t("account.profile.saveChanges")
                )}
              </Button>
            </div>
          </div>
        </div>
      </Form>
    </section>
  );
};
