/** Validator shape every inline field supplies: normalize a draft or return an error key. */
export type InlineValidator<TDraft, TValue> = (
  draft: TDraft,
) => { ok: true; value: TValue } | { ok: false; errorKey: string };

export type InlineSelectOption = { value: string; label: string };
