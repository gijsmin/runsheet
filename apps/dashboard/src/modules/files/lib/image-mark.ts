export const getCompactImageMark = (name: string): string => {
  const compact = name.replace(/[^a-zA-Z0-9]/g, "");
  return (compact.slice(0, 2) || "?").toUpperCase();
};
