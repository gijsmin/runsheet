export type InlineReadDisplay = {
  text: string;
  isPlaceholder: boolean;
};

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
