import { type RefObject, useCallback, useEffect } from "react";

export const useFileInputTriggerBlur = <TTrigger extends HTMLElement>(
  fileInputRef: RefObject<HTMLInputElement | null>,
  triggerRef: RefObject<TTrigger | null>,
) => {
  const blurTrigger = useCallback(() => {
    triggerRef.current?.blur();
  }, [triggerRef]);

  // Native file dialogs can re-focus the opener on cancel, leaving a stale
  // focus-visible ring. Blur after both cancel and successful selection.
  useEffect(() => {
    const input = fileInputRef.current;
    if (!input) return;
    input.addEventListener("cancel", blurTrigger);
    return () => input.removeEventListener("cancel", blurTrigger);
  }, [blurTrigger, fileInputRef]);

  return blurTrigger;
};
