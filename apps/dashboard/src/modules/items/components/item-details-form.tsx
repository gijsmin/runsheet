import { useTranslation } from "@runsheet/i18n";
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
import { type Control, Controller } from "react-hook-form";
import { ITEM_CATEGORY_OPTIONS } from "@/modules/items/components/constants";
import { ItemColorPicker } from "@/modules/items/components/item-color-picker";
import { ItemIconPicker } from "@/modules/items/components/item-icon-picker";
import type { ItemCategory, ItemDraft } from "@/modules/items/components/types";
import { categoryLabel } from "@/modules/items/lib/item-labels";

/** Details-tab content for the item detail panel. Each visible field is a react-hook-form Controller. */
export const ItemDetailsForm = ({
  control,
  disabled,
}: {
  control: Control<ItemDraft>;
  disabled: boolean;
}) => {
  const t = useTranslation();
  return (
    <div className="flex flex-col gap-4 px-5 py-4">
      <div className="grid grid-cols-1 gap-4">
        <Controller
          control={control}
          name="name"
          render={({ field, fieldState }) => (
            <Field
              data-invalid={fieldState.invalid}
              className="gap-1.5 md:col-span-2"
            >
              <FieldLabel
                htmlFor="item-name"
                className="items-center gap-1 font-medium text-foreground text-xs"
              >
                {t("items.fields.name")}
                <span aria-hidden="true" className="text-destructive">
                  *
                </span>
              </FieldLabel>
              <Input
                {...field}
                id="item-name"
                disabled={disabled}
                aria-invalid={fieldState.invalid}
                aria-required="true"
                className="h-9"
              />
              <FieldError
                errors={[fieldState.error]}
                className="leading-snug"
              />
            </Field>
          )}
        />

        <Controller
          control={control}
          name="category"
          render={({ field }) => (
            <Field className="gap-1.5">
              <FieldLabel
                htmlFor="item-category"
                className="font-medium text-foreground text-xs"
              >
                {t("items.fields.category")}
              </FieldLabel>
              <Select
                value={field.value}
                disabled={disabled}
                onValueChange={(value) => field.onChange(value as ItemCategory)}
              >
                <SelectTrigger
                  id="item-category"
                  className="h-9 w-full bg-surface"
                  aria-label={t("items.fields.category")}
                >
                  <SelectValue>{categoryLabel(field.value, t)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {ITEM_CATEGORY_OPTIONS.map((category) => (
                    <SelectItem key={category} value={category}>
                      {categoryLabel(category, t)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        />

        <Controller
          control={control}
          name="color"
          render={({ field }) => (
            <Field className="gap-1.5">
              <FieldLabel
                htmlFor="item-color"
                className="font-medium text-foreground text-xs"
              >
                {t("items.fields.color")}
              </FieldLabel>
              <div className="flex min-h-9 items-center">
                <ItemColorPicker
                  value={field.value}
                  disabled={disabled}
                  onChange={field.onChange}
                />
              </div>
            </Field>
          )}
        />

        <Controller
          control={control}
          name="icon"
          render={({ field }) => (
            <Field className="gap-1.5 md:col-span-2">
              <FieldLabel
                htmlFor="item-icon"
                className="font-medium text-foreground text-xs"
              >
                {t("items.fields.icon")}
              </FieldLabel>
              <ItemIconPicker
                value={field.value}
                disabled={disabled}
                onChange={field.onChange}
              />
            </Field>
          )}
        />

        <Controller
          control={control}
          name="description"
          render={({ field }) => (
            <Field className="gap-1.5 md:col-span-2">
              <FieldLabel
                htmlFor="item-description"
                className="font-medium text-foreground text-xs"
              >
                {t("items.fields.description")}
              </FieldLabel>
              <Textarea
                {...field}
                id="item-description"
                disabled={disabled}
                aria-describedby="item-description-help"
                className="min-h-[88px] resize-y"
              />
              <FieldDescription
                id="item-description-help"
                className="text-text-3 text-xs leading-snug"
              >
                {t("items.detail.descriptionHelp")}
              </FieldDescription>
            </Field>
          )}
        />
      </div>
    </div>
  );
};
