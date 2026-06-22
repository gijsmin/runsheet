import { useTranslation } from "@runsheet/i18n";
import { ColorPicker } from "@runsheet/ui/components/forms/colorpicker";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@runsheet/ui/components/ui/field";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { cn } from "@runsheet/ui/lib/utils";
import { ChevronRightIcon, RotateCcwIcon } from "lucide-react";
import { useId } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import type { BriefingTemplateOption } from "@/modules/guestlists/api/use-briefing-templates-query";
import type { GuestlistDraft } from "@/modules/guestlists/lib/guestlist-detail-form";
import { suggestGuestlistSlug } from "@/modules/guestlists/lib/guestlist-form";
import { GuestlistDetailSection } from "./section";

const PREFIX_EXAMPLE_FALLBACK = "GST";
const BRIEFING_TEMPLATE_NONE = "__none__";

type GuestlistDetailsTabPanelProps = {
  form: UseFormReturn<GuestlistDraft>;
  watchedCodePrefix: string;
  watchedSlug: string;
  prefixChanged: boolean;
  detailsDisabled: boolean;
  showSlugEditor: boolean;
  briefingTemplates: readonly BriefingTemplateOption[];
  onToggleSlugEditor: () => void;
  onCodePrefixEdited: () => void;
};

/** Renders editable guestlist identity, color, description, and URL fields. */
export const GuestlistDetailsTabPanel = ({
  form,
  watchedCodePrefix,
  watchedSlug,
  prefixChanged,
  detailsDisabled,
  showSlugEditor,
  briefingTemplates,
  onToggleSlugEditor,
  onCodePrefixEdited,
}: GuestlistDetailsTabPanelProps) => {
  const t = useTranslation();
  const nameId = useId();
  const prefixId = useId();
  const colorId = useId();
  const descriptionId = useId();
  const slugId = useId();
  const briefingId = useId();

  return (
    <div className="space-y-5 p-5">
      <GuestlistDetailSection
        title={t("guestlists.detail.identityTitle")}
        description={t("guestlists.detail.identityDescription")}
      >
        <div className="grid grid-cols-[minmax(0,1fr)_72px] gap-x-3 gap-y-4 md:grid-cols-[minmax(0,1fr)_104px_72px] md:items-start">
          <Controller
            control={form.control}
            name="name"
            render={({ field, fieldState }) => (
              <Field
                data-invalid={fieldState.invalid}
                className="col-span-2 md:col-span-1"
              >
                <FieldLabel htmlFor={nameId}>
                  {t("guestlists.fields.name")}
                  <span className="ml-1 text-destructive">*</span>
                </FieldLabel>
                <Input
                  {...field}
                  id={nameId}
                  disabled={detailsDisabled}
                  aria-invalid={fieldState.invalid}
                />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />

          <Controller
            control={form.control}
            name="codePrefix"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={prefixId}>
                  {t("guestlists.fields.codePrefix")}
                  <span className="ml-1 text-destructive">*</span>
                </FieldLabel>
                <Input
                  id={prefixId}
                  value={field.value}
                  disabled={detailsDisabled}
                  aria-invalid={fieldState.invalid}
                  maxLength={3}
                  className="text-center font-mono uppercase tracking-wide"
                  onChange={(event) => {
                    onCodePrefixEdited();
                    const next = event.currentTarget.value
                      .toUpperCase()
                      .replace(/[^A-Z0-9]/g, "")
                      .slice(0, 3);
                    field.onChange(next);
                  }}
                />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />

          <Controller
            control={form.control}
            name="color"
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor={colorId}>
                  {t("guestlists.detail.colorLabel")}
                </FieldLabel>
                <div className="flex h-9 items-center">
                  <ColorPicker
                    id={colorId}
                    value={field.value}
                    onValueChange={field.onChange}
                    ariaLabel={t("guestlists.detail.colorLabel")}
                    disabled={detailsDisabled}
                    triggerSize="default"
                  />
                </div>
              </Field>
            )}
          />
        </div>

        <div className="text-text-3 text-xs">
          {t("guestlists.detail.prefixHelp", {
            example: watchedCodePrefix || PREFIX_EXAMPLE_FALLBACK,
          })}
        </div>

        {prefixChanged ? (
          <p className="text-status-yellow-fg text-xs">
            {t("guestlists.detail.prefixWarning")}
          </p>
        ) : null}

        <Controller
          control={form.control}
          name="description"
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor={descriptionId}>
                {t("guestlists.fields.description")}
              </FieldLabel>
              <Textarea
                {...field}
                id={descriptionId}
                rows={3}
                maxLength={2000}
                disabled={detailsDisabled}
                placeholder={t("guestlists.detail.descriptionPlaceholder")}
              />
            </Field>
          )}
        />

        <Controller
          control={form.control}
          name="briefingTemplateId"
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor={briefingId}>
                {t("guestlists.fields.briefingTemplate")}
              </FieldLabel>
              <Select
                value={field.value ?? BRIEFING_TEMPLATE_NONE}
                disabled={detailsDisabled}
                onValueChange={(value) =>
                  field.onChange(
                    value === BRIEFING_TEMPLATE_NONE ? null : value,
                  )
                }
              >
                <SelectTrigger id={briefingId}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={BRIEFING_TEMPLATE_NONE}>
                    {t("guestlists.detail.briefingTemplateNone")}
                  </SelectItem>
                  {briefingTemplates.map((template) => (
                    <SelectItem key={template.id} value={template.id}>
                      {template.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldDescription>
                {t("guestlists.detail.briefingTemplateHelp")}
              </FieldDescription>
            </Field>
          )}
        />
      </GuestlistDetailSection>

      <GuestlistDetailSection
        title={t("guestlists.detail.urlTitle")}
        description={t("guestlists.detail.urlDescription")}
      >
        <button
          type="button"
          className="inline-flex items-center gap-2 text-text-3 text-xs"
          disabled={detailsDisabled}
          onClick={onToggleSlugEditor}
        >
          <ChevronRightIcon
            className={cn(
              "size-3.5 transition-transform",
              showSlugEditor && "rotate-90",
            )}
            aria-hidden="true"
          />
          <span className="font-mono text-foreground">
            {watchedSlug || t("guestlists.detail.slugFallback")}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-primary">{t("guestlists.actions.edit")}</span>
        </button>
        {showSlugEditor ? (
          <div className="rounded-xl border border-border bg-surface-2 p-4">
            <Controller
              control={form.control}
              name="slug"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={slugId}>
                    {t("guestlists.fields.slug")}
                  </FieldLabel>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Input
                      {...field}
                      id={slugId}
                      disabled={detailsDisabled}
                      className="font-mono"
                      aria-invalid={fieldState.invalid}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={detailsDisabled}
                      onClick={() =>
                        field.onChange(
                          suggestGuestlistSlug(form.getValues("name")),
                        )
                      }
                    >
                      <RotateCcwIcon
                        data-icon="inline-start"
                        aria-hidden="true"
                      />
                      {t("guestlists.actions.regenerateFromName")}
                    </Button>
                  </div>
                  <FieldError errors={[fieldState.error]} />
                  <FieldDescription>
                    {t("guestlists.detail.slugHelp")}
                  </FieldDescription>
                </Field>
              )}
            />
          </div>
        ) : null}
      </GuestlistDetailSection>
    </div>
  );
};
