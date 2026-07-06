import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { cn } from "@runsheet/ui/lib/utils";
import {
  type AttendeeDetailsField,
  type AttendeeDetailsFieldSource,
  attendeeDetailsConfigSchema,
  type BlockNode,
} from "@runsheet/validation";
import { GripVerticalIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import type { AttendeeDetailsCustomFieldOption } from "../../core/editor-state";
import {
  VARIABLE_PILL_CLASS,
  VARIABLE_PILL_STYLE,
} from "../../lib/editor-control-styles";

type AttendeeDetailsNode = BlockNode & {
  attrs: Record<string, unknown>;
};

type SourceOption = {
  value: string;
  label: string;
  defaultLabel: string;
  group: "attendee" | "guestlist" | "assignedItems" | "customFields";
  source: AttendeeDetailsFieldSource;
};

type SourceGroup = {
  value: SourceOption["group"];
  label: string;
  options: SourceOption[];
};

const NEW_ROW_LABEL = "New row";

const sourceValue = (source: AttendeeDetailsFieldSource): string => {
  if (source.type === "variable")
    return `variable:${source.scope}:${source.key}`;
  if (source.type === "customField") return `customField:${source.key}`;
  return "customFields:all";
};

const Chip = ({ children }: { children: ReactNode }) => (
  <span
    className={cn(VARIABLE_PILL_CLASS, "max-w-full truncate text-[11px]")}
    style={VARIABLE_PILL_STYLE}
  >
    {children}
  </span>
);

const visibleFields = (fields: AttendeeDetailsField[]) =>
  fields.filter((field) => field.visible !== false);

const buildSourceOptions = (
  t: ReturnType<typeof useTranslation>,
  customFields: AttendeeDetailsCustomFieldOption[],
  fields: AttendeeDetailsField[],
): SourceOption[] => {
  const options: SourceOption[] = [
    {
      value: "variable:attendee:fullName",
      label: t("templates.variables.attendee.fullName"),
      defaultLabel: "Attendee",
      group: "attendee",
      source: { type: "variable", scope: "attendee", key: "fullName" },
    },
    {
      value: "variable:attendee:firstName",
      label: t("templates.variables.attendee.firstName"),
      defaultLabel: t("templates.variables.attendee.firstName"),
      group: "attendee",
      source: { type: "variable", scope: "attendee", key: "firstName" },
    },
    {
      value: "variable:attendee:lastName",
      label: t("templates.variables.attendee.lastName"),
      defaultLabel: t("templates.variables.attendee.lastName"),
      group: "attendee",
      source: { type: "variable", scope: "attendee", key: "lastName" },
    },
    {
      value: "variable:attendee:email",
      label: t("templates.variables.attendee.email"),
      defaultLabel: t("templates.variables.attendee.email"),
      group: "attendee",
      source: { type: "variable", scope: "attendee", key: "email" },
    },
    {
      value: "variable:guestlist:name",
      label: t("templates.variables.guestlist.name"),
      defaultLabel: "Partner",
      group: "guestlist",
      source: { type: "variable", scope: "guestlist", key: "name" },
    },
    {
      value: "variable:assignedItems:list",
      label: t("templates.variables.assignedItems.list"),
      defaultLabel: t("templates.variables.assignedItems.list"),
      group: "assignedItems",
      source: { type: "variable", scope: "assignedItems", key: "list" },
    },
    {
      value: "variable:assignedItems:count",
      label: t("templates.variables.assignedItems.count"),
      defaultLabel: t("templates.variables.assignedItems.count"),
      group: "assignedItems",
      source: { type: "variable", scope: "assignedItems", key: "count" },
    },
    {
      value: "customFields:all",
      label: t("templates.editor.managed.fields.allCustomFields"),
      defaultLabel: t("templates.editor.managed.fields.allCustomFields"),
      group: "customFields",
      source: { type: "customFields", mode: "all" },
    },
  ];

  const seen = new Set<string>();
  for (const field of customFields) {
    if (seen.has(field.key)) continue;
    seen.add(field.key);
    options.push({
      value: `customField:${field.key}`,
      label: field.label,
      defaultLabel: field.label,
      group: "customFields",
      source: {
        type: "customField",
        key: field.key,
        labelFallback: field.label,
      },
    });
  }

  for (const field of fields) {
    if (field.source.type !== "customField") continue;
    if (seen.has(field.source.key)) continue;
    seen.add(field.source.key);
    options.push({
      value: sourceValue(field.source),
      label:
        field.source.labelFallback ??
        t("templates.editor.managed.fields.missingCustomField"),
      defaultLabel:
        field.source.labelFallback ??
        t("templates.editor.managed.fields.missingCustomField"),
      group: "customFields",
      source: field.source,
    });
  }

  return options;
};

const groupSourceOptions = (
  t: ReturnType<typeof useTranslation>,
  options: SourceOption[],
): SourceGroup[] => {
  const groups: Array<{ value: SourceOption["group"]; label: string }> = [
    { value: "attendee", label: t("templates.scopes.attendee") },
    { value: "guestlist", label: t("templates.scopes.guestlist") },
    { value: "assignedItems", label: t("templates.scopes.assignedItems") },
    { value: "customFields", label: t("templates.scopes.customField") },
  ];
  return groups
    .map((group) => ({
      ...group,
      options: options.filter((option) => option.group === group.value),
    }))
    .filter((group) => group.options.length > 0);
};

const sourceLabel = (
  source: AttendeeDetailsFieldSource,
  options: SourceOption[],
  fallback: string,
): string =>
  options.find((option) => option.value === sourceValue(source))?.label ??
  fallback;

const AttendeeDetailsPreview = ({
  fields,
  options,
}: {
  fields: AttendeeDetailsField[];
  options: SourceOption[];
}) => {
  const t = useTranslation();
  const rows = visibleFields(fields);
  if (rows.length === 0) {
    return (
      <p className="rounded-md border border-border-1 border-dashed bg-surface-2 px-3 py-3 text-text-3 text-xs">
        {t("templates.editor.managed.fields.emptyRows")}
      </p>
    );
  }
  return (
    <div className="divide-y divide-border-1 rounded-md border border-border-1 bg-surface-2 px-3 mt-3">
      {rows.map((field) => (
        <div key={field.id} className="flex items-center gap-3 py-2.5">
          <p className="w-28 shrink-0 truncate font-medium text-[10px] text-text-4 uppercase tracking-wide">
            {field.label || t("templates.editor.managed.fields.rowLabel")}
          </p>
          <div className="min-w-0">
            <Chip>
              {sourceLabel(
                field.source,
                options,
                t("templates.editor.managed.fields.unsupportedSource"),
              )}
            </Chip>
          </div>
        </div>
      ))}
    </div>
  );
};

const SortableFieldRow = ({
  field,
  sourceOptions,
  sourceGroups,
  readOnly,
  labelRef,
  onPatch,
  onRemove,
}: {
  field: AttendeeDetailsField;
  sourceOptions: SourceOption[];
  sourceGroups: SourceGroup[];
  readOnly: boolean;
  labelRef: (node: HTMLInputElement | null) => void;
  onPatch: (patch: Partial<AttendeeDetailsField>) => void;
  onRemove: () => void;
}) => {
  const t = useTranslation();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: field.id, disabled: readOnly });
  const currentValue = sourceValue(field.source);
  const selected =
    sourceOptions.find((option) => option.value === currentValue) ??
    sourceOptions[0];

  const changeSource = (value: string | null) => {
    const option = sourceOptions.find((entry) => entry.value === value);
    if (!option) return;
    onPatch({
      source: option.source,
      label:
        field.label.trim() === "" || field.label === NEW_ROW_LABEL
          ? option.defaultLabel
          : field.label,
    });
  };

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      data-dragging={isDragging}
      className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-2 border-border-1 border-t py-2 first:border-t-0 sm:grid-cols-[1.5rem_minmax(0,1fr)_minmax(12rem,16rem)_auto]"
    >
      <button
        type="button"
        className="touch-none rounded p-1 text-text-4 transition-colors hover:bg-hover hover:text-text-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={t("templates.editor.managed.fields.reorderRow", {
          label: field.label || t("templates.editor.managed.fields.row"),
        })}
        disabled={readOnly}
        {...attributes}
        {...listeners}
      >
        <GripVerticalIcon className="size-4" aria-hidden="true" />
      </button>

      <Input
        ref={labelRef}
        size="sm"
        aria-label={t("templates.editor.managed.fields.rowLabel")}
        value={field.label}
        disabled={readOnly}
        onChange={(event) => onPatch({ label: event.target.value })}
      />

      <Select
        value={selected?.value ?? ""}
        disabled={readOnly || sourceOptions.length === 0}
        onValueChange={changeSource}
      >
        <SelectTrigger
          size="sm"
          className="col-span-2 w-full min-w-0 sm:col-span-1"
          aria-label={t("templates.editor.managed.fields.rowValue")}
        >
          <SelectValue>
            {(value) =>
              sourceOptions.find((option) => option.value === value)?.label ??
              t("templates.editor.managed.fields.unsupportedSource")
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent align="start" className="min-w-56">
          {sourceGroups.map((group) => (
            <SelectGroup key={group.value}>
              <SelectLabel>{group.label}</SelectLabel>
              {group.options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>

      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        className="justify-self-end"
        aria-label={t("templates.editor.managed.fields.removeRow", {
          label: field.label || t("templates.editor.managed.fields.row"),
        })}
        disabled={readOnly}
        onClick={onRemove}
      >
        <Trash2Icon className="size-4" aria-hidden="true" />
      </Button>
    </div>
  );
};

/** Inline editor/preview for the attendee_details block body. */
export const AttendeeDetailsInlineEditor = ({
  node,
  selected,
  readOnly,
  customFields,
  onChange,
}: {
  node: AttendeeDetailsNode;
  selected: boolean;
  readOnly: boolean;
  customFields: AttendeeDetailsCustomFieldOption[];
  onChange: (node: BlockNode) => void;
}) => {
  const t = useTranslation();
  const parsed = attendeeDetailsConfigSchema.safeParse(node.attrs);
  const config = parsed.success
    ? parsed.data
    : attendeeDetailsConfigSchema.parse({});
  const fields = config.fields;
  const sourceOptions = useMemo(
    () => buildSourceOptions(t, customFields, fields),
    [t, customFields, fields],
  );
  const sourceGroups = useMemo(
    () => groupSourceOptions(t, sourceOptions),
    [t, sourceOptions],
  );
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const labelRefs = useRef(new Map<string, HTMLInputElement>());
  const [focusId, setFocusId] = useState<string | null>(null);

  useEffect(() => {
    if (!focusId) return;
    labelRefs.current.get(focusId)?.focus();
    setFocusId(null);
  }, [focusId]);

  const updateFields = (next: AttendeeDetailsField[]) => {
    onChange({ ...node, attrs: { ...config, fields: next } } as BlockNode);
  };

  const patch = (id: string, next: Partial<AttendeeDetailsField>) =>
    updateFields(
      fields.map((field) => (field.id === id ? { ...field, ...next } : field)),
    );

  const remove = (id: string) =>
    updateFields(fields.filter((field) => field.id !== id));

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = fields.findIndex((field) => field.id === active.id);
    const to = fields.findIndex((field) => field.id === over.id);
    if (from < 0 || to < 0) return;
    updateFields(arrayMove(fields, from, to));
  };

  const addRow = () => {
    const option =
      sourceOptions.find(
        (entry) => entry.value === "variable:attendee:fullName",
      ) ?? sourceOptions[0];
    if (!option) return;
    const id = crypto.randomUUID();
    updateFields([
      ...fields,
      {
        id,
        label: NEW_ROW_LABEL,
        source: option.source,
        visible: true,
      },
    ]);
    setFocusId(id);
  };

  if (!selected || readOnly) {
    return <AttendeeDetailsPreview fields={fields} options={sourceOptions} />;
  }

  return (
    <div className="rounded-md border border-border-1 bg-surface-2 px-2 mt-3">
      {fields.length === 0 ? (
        <p className="px-2 py-4 text-center text-text-3 text-xs">
          {t("templates.editor.managed.fields.emptyRows")}
        </p>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
        >
          <SortableContext
            items={fields.map((field) => field.id)}
            strategy={verticalListSortingStrategy}
          >
            {fields.map((field) => (
              <SortableFieldRow
                key={field.id}
                field={field}
                sourceOptions={sourceOptions}
                sourceGroups={sourceGroups}
                readOnly={readOnly}
                labelRef={(node) => {
                  if (node) labelRefs.current.set(field.id, node);
                  else labelRefs.current.delete(field.id);
                }}
                onPatch={(next) => patch(field.id, next)}
                onRemove={() => remove(field.id)}
              />
            ))}
          </SortableContext>
        </DndContext>
      )}

      <div className="border-border-1 border-t py-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="w-full justify-center"
          onClick={addRow}
        >
          <PlusIcon className="size-4" data-icon="inline-start" />
          {t("templates.editor.managed.fields.addRow")}
        </Button>
      </div>
    </div>
  );
};
