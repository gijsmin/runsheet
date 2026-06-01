export type FormattedLimit =
  | { kind: "unlimited" }
  | { kind: "value"; value: string };

const numberFormatter = new Intl.NumberFormat("en-US");

export const formatLimit = (limit: number | null): FormattedLimit => {
  if (limit === null) return { kind: "unlimited" };
  return { kind: "value", value: numberFormatter.format(limit) };
};
