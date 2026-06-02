import type * as React from "react";

export const buildVirtualRowStyle = ({
  start,
  style,
}: {
  start: number;
  style: React.CSSProperties | undefined;
}): React.CSSProperties => ({
  position: "absolute",
  top: 0,
  left: 0,
  width: "100%",
  transform: `translateY(${start}px)`,
  ...style,
});
