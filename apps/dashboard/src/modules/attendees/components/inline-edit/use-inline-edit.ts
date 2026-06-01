import { useTranslation } from "@runsheet/i18n";
import {
  type RefObject,
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { coerceAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
import {
  getInlineCommit,
  initialInlineEditState,
  inlineEditReducer,
} from "@/modules/attendees/lib/inline-edit";
import type { InlineValidator } from "./inline-edit-types";

type UseInlineEditArgs<TDraft, TValue> = {
  /** The stored value (read display + the no-op comparison baseline). */
  value: TValue;
  /** Seeds the draft when edit begins (e.g. the stored value as an input string). */
  toDraft: (value: TValue) => TDraft;
  validate: InlineValidator<TDraft, TValue>;
  equals: (next: TValue, stored: TValue) => boolean;
  /** Persists a committed value; rejects on failure (mapped to an inline error + toast). */
  commit: (value: TValue) => Promise<unknown>;
  /** Read trigger refocused after a keyboard (Enter/Escape) exit — never on blur. */
  triggerRef?: RefObject<HTMLElement | null> | undefined;
};

/**
 * Hook owning one inline field's read↔edit lifecycle on top of the pure
 * `inlineEditReducer` + `getInlineCommit`. Enter/blur commit; a no-op skips the
 * mutation, an invalid draft stays in edit with an inline error, a valid change
 * persists with a per-field pending state. A failed save stays in edit and shows
 * the mapped app-error key (also raised as a toast by the caller's `commit`).
 */
export const useInlineEdit = <TDraft, TValue>({
  value,
  toDraft,
  validate,
  equals,
  commit,
  triggerRef,
}: UseInlineEditArgs<TDraft, TValue>) => {
  const t = useTranslation();
  const [state, dispatch] = useReducer(
    inlineEditReducer<TDraft>,
    toDraft(value),
    initialInlineEditState,
  );
  const [pending, setPending] = useState(false);
  // Latest stored value so a blur firing after a refetch compares against fresh data.
  const valueRef = useRef(value);
  valueRef.current = value;

  // Set on a keyboard exit (Enter/Escape) so focus returns to the read trigger;
  // left false on blur, where focus is intentionally moving elsewhere.
  const refocusRef = useRef(false);
  const requestRefocus = useCallback(() => {
    refocusRef.current = true;
  }, []);

  const beginEdit = useCallback(() => {
    refocusRef.current = false;
    dispatch({ type: "start", value: toDraft(valueRef.current) });
  }, [toDraft]);

  const cancel = useCallback(() => {
    dispatch({ type: "cancel", value: toDraft(valueRef.current) });
  }, [toDraft]);

  const change = useCallback((draft: TDraft) => {
    dispatch({ type: "change", value: draft });
  }, []);

  const commitNow = useCallback(
    (draft: TDraft) => {
      const decision = getInlineCommit({
        draft,
        stored: valueRef.current,
        validate,
        equals,
      });
      if (decision.kind === "noop") {
        cancel();
        return;
      }
      if (decision.kind === "invalid") {
        dispatch({ type: "change", value: draft });
        dispatch({ type: "setError", errorKey: decision.errorKey });
        return;
      }
      setPending(true);
      void commit(decision.value)
        .then(() => {
          dispatch({ type: "cancel", value: toDraft(valueRef.current) });
        })
        .catch((error) => {
          // Stay in edit; surface the mapped error inline AND as a toast.
          const appError = coerceAppError(error);
          const key = getSafeAppErrorMessageKey(appError);
          toast.error(t(key));
          dispatch({ type: "setError", errorKey: key });
        })
        .finally(() => setPending(false));
    },
    [cancel, commit, equals, t, toDraft, validate],
  );

  // Return focus to the read trigger after a keyboard-driven exit so keyboard
  // users land back on the value they just edited (a11y); a blur leaves it alone.
  useEffect(() => {
    if (state.mode === "read" && refocusRef.current) {
      refocusRef.current = false;
      triggerRef?.current?.focus();
    }
  }, [state.mode, triggerRef]);

  return {
    state,
    beginEdit,
    cancel,
    change,
    commitNow,
    pending,
    requestRefocus,
  } as const;
};
