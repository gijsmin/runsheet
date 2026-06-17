import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "@runsheet/ui/motion/react";
import { ChevronDownIcon } from "lucide-react";
import { BlockHeader, PropRow, Surface } from "../attendee-detail-page-blocks";
import type {
  AttendeeDetailData,
  AttendeeDetailEditing,
  DetailField,
} from "../attendee-detail-view-model";
import { EditableDetailRow } from "../editable-detail-row";

const DetailRow = ({
  field,
  editing,
}: {
  field: DetailField;
  editing?: AttendeeDetailEditing | undefined;
}) => {
  const customField =
    editing && field.fieldId
      ? editing.activeFields.find((entry) => entry.id === field.fieldId)
      : undefined;
  if (editing && customField) {
    return (
      <EditableDetailRow
        label={field.key}
        field={customField}
        value={editing.storedById.get(customField.id) ?? null}
        activeFields={editing.activeFields}
        storedById={editing.storedById}
        onCommit={editing.onSaveCustomFields}
        readOnly={!editing.canEditFields}
      />
    );
  }
  return <PropRow field={field} />;
};

export const DetailsSection = ({
  data,
  expanded,
  onToggle,
  editing,
  className,
}: {
  data: AttendeeDetailData;
  expanded: boolean;
  onToggle: () => void;
  editing?: AttendeeDetailEditing | undefined;
  className?: string;
}) => {
  const t = useTranslation();
  const reduceMotion = useReducedMotion();
  return (
    <section className={cn("w-full min-w-0", className)}>
      <BlockHeader title={t("attendees.detail.page.detailsTitle")} />
      <Surface>
        {data.details.map((field) => (
          <DetailRow key={field.key} field={field} editing={editing} />
        ))}
        <AnimatePresence initial={false}>
          {expanded ? (
            <motion.div
              key="overflow"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: 0.16, ease: [0.4, 0, 0.2, 1] }
              }
              className="overflow-hidden"
            >
              {/* The first overflow row loses its [&+&] divider once it is no
                  longer an adjacent sibling of the visible rows, so the wrapper
                  draws that top divider. Border lives here (not on the animating
                  motion.div) to avoid a 1px residual line at height 0. */}
              <div className="border-border-1 border-t">
                {data.detailsOverflow.map((field) => (
                  <DetailRow key={field.key} field={field} editing={editing} />
                ))}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
        {data.detailsOverflow.length > 0 ? (
          <Button
            type="button"
            variant="ghost"
            onClick={onToggle}
            aria-expanded={expanded}
            className="flex h-auto w-full justify-start rounded-none border-border-1 border-x-0 border-t border-b-0 px-3.5 py-2 font-medium text-brand text-xxs hover:bg-hover"
          >
            <ChevronDownIcon
              aria-hidden="true"
              className={cn(
                "size-3.5 text-brand transition-transform motion-reduce:transition-none",
                expanded && "rotate-180",
              )}
            />
            <span>
              {expanded
                ? t("attendees.detail.page.showFewerFields")
                : t("attendees.detail.page.showMoreFields", {
                    count: data.detailsOverflow.length,
                  })}
            </span>
          </Button>
        ) : null}
      </Surface>
    </section>
  );
};
