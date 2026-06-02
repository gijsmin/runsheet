import type { CSSProperties } from "react";

export const buildAttendeeHeaderSubtitleSegments = ({
  guestlistName,
  subtitleDetail,
  displayId,
}: {
  guestlistName: string;
  subtitleDetail: string | null;
  displayId: string;
}): string[] => [
  guestlistName,
  ...(subtitleDetail?.trim() ? [subtitleDetail] : []),
  displayId,
];

export type HeaderEmailPresentation =
  | { kind: "hidden" }
  | { kind: "static"; label: string }
  | { kind: "editable"; label: string; muted: boolean };

export const buildHeaderEmailPresentation = ({
  email,
  canEdit,
  placeholder,
}: {
  email: string | null;
  canEdit: boolean;
  placeholder: string;
}): HeaderEmailPresentation => {
  if (!canEdit)
    return email ? { kind: "static", label: email } : { kind: "hidden" };
  return {
    kind: "editable",
    label: email ?? placeholder,
    muted: !email,
  };
};

export const buildHeaderItemPillStyle = (
  color: string | null,
): CSSProperties => {
  const tone = color ?? "var(--brand)";
  return {
    backgroundColor: `color-mix(in oklab, ${tone} 12%, transparent)`,
    borderColor: `color-mix(in oklab, ${tone} 22%, transparent)`,
    color: `color-mix(in oklab, ${tone} 62%, var(--foreground))`,
  };
};
