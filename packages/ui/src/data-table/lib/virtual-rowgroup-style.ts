import type * as React from "react";

export const getVirtualRowGroupStyle = ({
  renderAll,
  totalSize,
}: {
  renderAll: boolean;
  totalSize: number;
}): React.CSSProperties | undefined =>
  renderAll ? undefined : { height: `${totalSize}px` };
