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
