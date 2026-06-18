export type InlineReadDisplay = {
  text: string;
  isPlaceholder: boolean;
};

/** Read-state text for an inline field: the value, or the placeholder when blank. */
export const getInlineReadDisplay = ({
  display,
  placeholder,
}: {
  display: string;
  placeholder: string;
}): InlineReadDisplay =>
  display.trim().length === 0
    ? { text: placeholder, isPlaceholder: true }
    : { text: display, isPlaceholder: false };
