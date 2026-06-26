import { useTranslation } from "@runsheet/i18n";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import {
  BRIEFING_OPTION_DISABLED,
  BRIEFING_OPTION_NOT_SET,
  type BriefingAssignmentRow,
  briefingRowSelectValue,
} from "../../lib/briefing-assignment-rows";

/** A briefing_page template option offered in the per-row Select. */
export type BriefingTemplateOption = {
  id: string;
  name: string;
};

/**
 * Per-guestlist briefing control. Surfaces three reachable states — a template,
 * Disabled (opt-out), or Not set / inherits — and reports the raw selected value
 * up; the container decides which mutation that implies. Disabled when the viewer
 * lacks `event.templates.manage` (convenience only — backend stays authoritative).
 */
export const BriefingAssignmentSelect = ({
  row,
  templates,
  disabled,
  pending,
  onSelect,
}: {
  row: BriefingAssignmentRow;
  templates: readonly BriefingTemplateOption[];
  disabled: boolean;
  pending: boolean;
  onSelect: (value: string) => void;
}) => {
  const t = useTranslation();
  const value = briefingRowSelectValue(row);

  return (
    <Select
      value={value}
      disabled={disabled || pending}
      onValueChange={(next) => onSelect(next ?? BRIEFING_OPTION_NOT_SET)}
    >
      <SelectTrigger
        size="sm"
        aria-label={t("templates.assignments.selectLabel", {
          guestlist: row.guestlistName,
        })}
        className="w-full max-w-72"
      >
        <SelectValue>
          {row.state === "use-template" ? (
            (row.templateName ?? value)
          ) : row.state === "disabled" ? (
            t("templates.assignments.optionDisabled")
          ) : (
            <span className="text-text-3">
              {t("templates.assignments.optionNotSet")}
            </span>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={BRIEFING_OPTION_NOT_SET}>
          {t("templates.assignments.optionNotSet")}
        </SelectItem>
        <SelectItem value={BRIEFING_OPTION_DISABLED}>
          {t("templates.assignments.optionDisabled")}
        </SelectItem>
        {templates.length > 0 ? (
          <>
            <SelectSeparator />
            <SelectGroup>
              <SelectLabel>
                {t("templates.assignments.optionsTemplatesLabel")}
              </SelectLabel>
              {templates.map((template) => (
                <SelectItem key={template.id} value={template.id}>
                  {template.name}
                </SelectItem>
              ))}
            </SelectGroup>
          </>
        ) : null}
      </SelectContent>
    </Select>
  );
};
