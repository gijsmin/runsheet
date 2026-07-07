"use client";

import { CalendarIcon, ChevronDownIcon } from "lucide-react";
import * as React from "react";
import type { DateRange } from "react-day-picker";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import { Calendar } from "../ui/calendar";
import { Field, FieldGroup, FieldLabel } from "../ui/field";
import { Input } from "../ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Separator } from "../ui/separator";

type DatePickerButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  "children" | "className" | "disabled" | "id" | "variant"
>;

export type DatePickerCalendarProps = Omit<
  React.ComponentProps<typeof Calendar>,
  "mode" | "selected" | "onSelect" | "required"
>;

type DatePickerTimeInputProps = Omit<
  React.ComponentProps<typeof Input>,
  "className" | "disabled" | "onChange" | "step" | "type" | "value"
>;

export type DatePickerTimeProps = {
  label?: React.ReactNode;
  step?: React.ComponentProps<typeof Input>["step"];
  className?: string;
  inputClassName?: string;
  inputProps?: DatePickerTimeInputProps;
};

export type DatePickerRangeTimeProps =
  | boolean
  | {
      from?: boolean | DatePickerTimeProps;
      to?: boolean | DatePickerTimeProps;
      className?: string;
    };

type DatePickerCommonProps = {
  id?: string;
  placeholder?: React.ReactNode;
  className?: string;
  disabled?: boolean;
  align?: React.ComponentProps<typeof PopoverContent>["align"];
  contentClassName?: string;
  buttonProps?: DatePickerButtonProps;
};

export type DatePickerSingleProps = DatePickerCommonProps & {
  mode: "single";
  value: Date | undefined;
  onValueChange: (value: Date | undefined) => void;
  formatDate?: (date: Date) => React.ReactNode;
  calendarProps?: DatePickerCalendarProps;
  time?: boolean | DatePickerTimeProps;
};

export type DatePickerRangeProps = DatePickerCommonProps & {
  mode: "range";
  value: DateRange | undefined;
  onValueChange: (value: DateRange | undefined) => void;
  formatRange?: (range: DateRange) => React.ReactNode;
  calendarProps?: DatePickerCalendarProps;
  time?: DatePickerRangeTimeProps;
};

export type DatePickerProps = DatePickerSingleProps | DatePickerRangeProps;

/** Controlled date picker primitive composed from the shared Popover and Calendar. */
function DatePicker(props: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const placeholder = props.placeholder ?? "Pick a date";
  const isEmpty = props.mode === "single" ? !props.value : !props.value?.from;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            {...props.buttonProps}
            variant="outline"
            id={props.id}
            data-empty={isEmpty}
            disabled={props.disabled}
            className={cn(
              "justify-between text-left font-normal data-[empty=true]:text-muted-foreground",
              props.className,
            )}
          />
        }
      >
        <CalendarIcon data-icon="inline-start" />
        {props.mode === "single"
          ? renderSingleValue(
              props.value,
              placeholder,
              props.formatDate,
              isSingleTimeEnabled(props.time),
            )
          : renderRangeValue(
              props.value,
              placeholder,
              props.formatRange,
              isRangeTimeEnabled(props.time),
            )}
        <ChevronDownIcon data-icon="inline-end" />
      </PopoverTrigger>
      <PopoverContent
        className={cn("w-auto p-0", props.contentClassName)}
        align={props.align ?? "start"}
      >
        {props.mode === "single" ? (
          <SingleDatePickerContent {...props} onOpenChange={setOpen} />
        ) : (
          <RangeDatePickerContent {...props} />
        )}
      </PopoverContent>
    </Popover>
  );
}

function SingleDatePickerContent({
  calendarProps,
  disabled,
  onOpenChange,
  onValueChange,
  time,
  value,
}: DatePickerSingleProps & {
  onOpenChange: (open: boolean) => void;
}) {
  const { defaultMonth, ...calendarPropsWithoutDefaultMonth } =
    calendarProps ?? {};
  const resolvedDefaultMonth = defaultMonth ?? value;

  return (
    <>
      <Calendar
        {...calendarPropsWithoutDefaultMonth}
        mode="single"
        selected={value}
        {...(resolvedDefaultMonth
          ? { defaultMonth: resolvedDefaultMonth }
          : {})}
        onSelect={(date) => {
          onValueChange(date ? copyTime(date, value) : undefined);
          if (!isSingleTimeEnabled(time)) {
            onOpenChange(false);
          }
        }}
      />
      <SingleDatePickerTime
        onValueChange={onValueChange}
        time={time}
        value={value}
        {...(disabled !== undefined ? { disabled } : {})}
      />
    </>
  );
}

function RangeDatePickerContent({
  calendarProps,
  disabled,
  onValueChange,
  time,
  value,
}: DatePickerRangeProps) {
  const { defaultMonth, numberOfMonths, ...calendarPropsWithoutDefaults } =
    calendarProps ?? {};
  const resolvedDefaultMonth = defaultMonth ?? value?.from;

  return (
    <>
      <Calendar
        {...calendarPropsWithoutDefaults}
        mode="range"
        selected={value}
        {...(resolvedDefaultMonth
          ? { defaultMonth: resolvedDefaultMonth }
          : {})}
        numberOfMonths={numberOfMonths ?? 2}
        onSelect={(range) => onValueChange(copyRangeTimes(range, value))}
      />
      <RangeDatePickerTime
        onValueChange={onValueChange}
        time={time}
        value={value}
        {...(disabled !== undefined ? { disabled } : {})}
      />
    </>
  );
}

function SingleDatePickerTime({
  disabled,
  onValueChange,
  time,
  value,
}: {
  disabled?: boolean;
  onValueChange: DatePickerSingleProps["onValueChange"];
  time: DatePickerSingleProps["time"];
  value: Date | undefined;
}) {
  const config = getTimeConfig(time, "Time");

  if (!config) {
    return null;
  }

  return (
    <>
      <Separator />
      <FieldGroup className="gap-3 p-3">
        <DatePickerTimeInput
          config={config}
          disabled={disabled || !value}
          onTimeChange={(timeValue) => {
            if (!value) {
              return;
            }
            onValueChange(setDateTime(value, timeValue));
          }}
          value={value}
        />
      </FieldGroup>
    </>
  );
}

function RangeDatePickerTime({
  disabled,
  onValueChange,
  time,
  value,
}: {
  disabled?: boolean;
  onValueChange: DatePickerRangeProps["onValueChange"];
  time: DatePickerRangeProps["time"];
  value: DateRange | undefined;
}) {
  const rangeConfig = getRangeTimeConfig(time);

  if (!rangeConfig) {
    return null;
  }

  const { className, from, to } = rangeConfig;

  return (
    <>
      <Separator />
      <FieldGroup
        className={cn(
          "gap-3 p-3",
          from && to && "sm:grid sm:grid-cols-2",
          className,
        )}
      >
        {from ? (
          <DatePickerTimeInput
            config={from}
            disabled={disabled || !value?.from}
            onTimeChange={(timeValue) => {
              if (!value?.from) {
                return;
              }
              onValueChange({
                ...value,
                from: setDateTime(value.from, timeValue),
              });
            }}
            value={value?.from}
          />
        ) : null}
        {to ? (
          <DatePickerTimeInput
            config={to}
            disabled={disabled || !value?.to}
            onTimeChange={(timeValue) => {
              if (!value?.to) {
                return;
              }
              onValueChange({
                ...value,
                to: setDateTime(value.to, timeValue),
              });
            }}
            value={value?.to}
          />
        ) : null}
      </FieldGroup>
    </>
  );
}

function DatePickerTimeInput({
  config,
  disabled,
  onTimeChange,
  value,
}: {
  config: RequiredTimeConfig;
  disabled?: boolean;
  onTimeChange: (value: string) => void;
  value: Date | undefined;
}) {
  const generatedId = React.useId();
  const inputId = config.inputProps?.id ?? generatedId;
  const step = config.step ?? 60;

  return (
    <Field className={cn("gap-1.5", config.className)}>
      {config.label ? (
        <FieldLabel
          htmlFor={inputId}
          className="text-xs font-medium text-muted-foreground"
        >
          {config.label}
        </FieldLabel>
      ) : null}
      <Input
        {...config.inputProps}
        id={inputId}
        type="time"
        step={step}
        value={formatTimeInputValue(value, step)}
        disabled={disabled}
        className={cn(config.inputClassName)}
        onChange={(event) => onTimeChange(event.currentTarget.value)}
      />
    </Field>
  );
}

function renderSingleValue(
  value: Date | undefined,
  placeholder: React.ReactNode,
  formatDate: DatePickerSingleProps["formatDate"],
  includeTime: boolean,
) {
  if (!value) {
    return <span>{placeholder}</span>;
  }

  return formatDate
    ? formatDate(value)
    : formatDisplayDate(value, includeTime, "long");
}

function renderRangeValue(
  value: DateRange | undefined,
  placeholder: React.ReactNode,
  formatRange: DatePickerRangeProps["formatRange"],
  includeTime: boolean,
) {
  if (!value?.from) {
    return <span>{placeholder}</span>;
  }

  if (formatRange) {
    return formatRange(value);
  }

  if (!value.to) {
    return formatDisplayDate(value.from, includeTime, "medium");
  }

  return (
    <>
      {formatDisplayDate(value.from, includeTime, "medium")} -{" "}
      {formatDisplayDate(value.to, includeTime, "medium")}
    </>
  );
}

const formatDisplayDate = (
  value: Date,
  includeTime: boolean,
  dateStyle: Intl.DateTimeFormatOptions["dateStyle"],
): string =>
  new Intl.DateTimeFormat(undefined, {
    dateStyle,
    ...(includeTime ? { timeStyle: "short" as const } : {}),
  }).format(value);

type RequiredTimeConfig = Omit<DatePickerTimeProps, "label"> & {
  label: React.ReactNode;
};

function getTimeConfig(
  time: boolean | DatePickerTimeProps | undefined,
  defaultLabel: React.ReactNode,
): RequiredTimeConfig | null {
  if (!time) {
    return null;
  }

  if (time === true) {
    return { label: defaultLabel };
  }

  return {
    ...time,
    label: time.label ?? defaultLabel,
  };
}

function getRangeTimeConfig(time: DatePickerRangeProps["time"]) {
  if (!time) {
    return null;
  }

  if (time === true) {
    return {
      from: getTimeConfig(true, "Start time"),
      to: getTimeConfig(true, "End time"),
    };
  }

  const from = getTimeConfig(time.from, "Start time");
  const to = getTimeConfig(time.to, "End time");

  if (!from && !to) {
    return null;
  }

  return {
    className: time.className,
    from,
    to,
  };
}

function isSingleTimeEnabled(time: DatePickerSingleProps["time"]) {
  return !!time;
}

function isRangeTimeEnabled(time: DatePickerRangeProps["time"]) {
  if (!time) {
    return false;
  }

  if (time === true) {
    return true;
  }

  return !!time.from || !!time.to;
}

function copyTime(date: Date, timeSource: Date | undefined) {
  if (!timeSource) {
    return date;
  }

  const next = new Date(date);
  next.setHours(
    timeSource.getHours(),
    timeSource.getMinutes(),
    timeSource.getSeconds(),
    timeSource.getMilliseconds(),
  );
  return next;
}

function copyRangeTimes(
  range: DateRange | undefined,
  timeSource: DateRange | undefined,
) {
  if (!range) {
    return undefined;
  }

  return {
    from: range.from ? copyTime(range.from, timeSource?.from) : undefined,
    to: range.to ? copyTime(range.to, timeSource?.to) : undefined,
  };
}

function setDateTime(date: Date, timeValue: string) {
  const [hours = "0", minutes = "0", seconds = "0"] = timeValue.split(":");
  const next = new Date(date);
  next.setHours(
    Number.parseInt(hours, 10) || 0,
    Number.parseInt(minutes, 10) || 0,
    Number.parseInt(seconds, 10) || 0,
    0,
  );
  return next;
}

function formatTimeInputValue(
  value: Date | undefined,
  step: React.ComponentProps<typeof Input>["step"],
) {
  if (!value) {
    return "";
  }

  const includesSeconds = Number(step) > 0 && Number(step) < 60;
  const hours = value.getHours().toString().padStart(2, "0");
  const minutes = value.getMinutes().toString().padStart(2, "0");

  if (!includesSeconds) {
    return `${hours}:${minutes}`;
  }

  return `${hours}:${minutes}:${value.getSeconds().toString().padStart(2, "0")}`;
}

export { DatePicker };
