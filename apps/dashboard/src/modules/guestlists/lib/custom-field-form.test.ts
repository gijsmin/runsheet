import { describe, expect, it, vi } from "vitest";
import { AppError, type AppErrorCode } from "@/lib/app-error";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";
import {
  applyFieldErrorsToForm,
  customFieldOptionCount,
  defaultValuePlaceholder,
  draftToCreateInput,
  draftToUpdateInput,
  emptyFieldDraft,
  type FieldDraft,
  fieldDraftResolver,
  fieldToDraft,
  fieldTypeLabel,
  mapFieldError,
  nullableTrim,
  optionsInput,
  stringifyDefaultValue,
  validateFieldDraft,
} from "@/modules/guestlists/lib/custom-field-form";

const t = ((key: string) => key) as ReturnType<
  typeof import("@runsheet/i18n").useTranslation
>;

const buildField = (overrides: Partial<CustomFieldRecord>): CustomFieldRecord =>
  ({
    id: overrides.id ?? "field_1",
    label: overrides.label ?? "Notes",
    type: overrides.type ?? "TEXT",
    description: overrides.description ?? null,
    required: overrides.required ?? false,
    sticky: overrides.sticky ?? false,
    options: overrides.options ?? null,
    defaultValue: overrides.defaultValue ?? null,
  }) as unknown as CustomFieldRecord;

describe("emptyFieldDraft", () => {
  it("returns a TEXT draft with empty values", () => {
    const draft = emptyFieldDraft();
    expect(draft).toEqual({
      label: "",
      type: "TEXT",
      description: "",
      required: false,
      pinned: false,
      portalEditable: false,
      defaultValue: "",
      options: [],
    });
  });
});

describe("nullableTrim", () => {
  it("returns trimmed value when non-empty", () => {
    expect(nullableTrim("  hello  ")).toBe("hello");
  });

  it("returns null when empty after trim", () => {
    expect(nullableTrim("   ")).toBeNull();
    expect(nullableTrim("")).toBeNull();
  });
});

describe("optionsInput", () => {
  const baseDraft: FieldDraft = {
    label: "Drink",
    type: "TEXT",
    description: "",
    required: false,
    pinned: false,
    portalEditable: false,
    defaultValue: "",
    options: [
      { id: "opt_1", label: "Wine", value: "wine" },
      { id: "opt_2", label: "Beer", value: "beer" },
    ],
  };

  it("returns null for non-select field types", () => {
    expect(optionsInput({ ...baseDraft, type: "TEXT" })).toBeNull();
    expect(optionsInput({ ...baseDraft, type: "EMAIL" })).toBeNull();
    expect(optionsInput({ ...baseDraft, type: "CHECKBOX" })).toBeNull();
  });

  it("serializes options for SELECT", () => {
    const serialized = optionsInput({ ...baseDraft, type: "SELECT" });
    expect(serialized).not.toBeNull();
    expect(serialized).toHaveLength(2);
  });

  it("serializes options for MULTI_SELECT", () => {
    const serialized = optionsInput({ ...baseDraft, type: "MULTI_SELECT" });
    expect(serialized).not.toBeNull();
    expect(serialized).toHaveLength(2);
  });
});

describe("fieldTypeLabel", () => {
  it("returns the matching i18n key for every field type", () => {
    expect(fieldTypeLabel("TEXT", t)).toBe("guestlists.types.TEXT");
    expect(fieldTypeLabel("LONG_TEXT", t)).toBe("guestlists.types.LONG_TEXT");
    expect(fieldTypeLabel("EMAIL", t)).toBe("guestlists.types.EMAIL");
    expect(fieldTypeLabel("PHONE", t)).toBe("guestlists.types.PHONE");
    expect(fieldTypeLabel("NUMBER", t)).toBe("guestlists.types.NUMBER");
    expect(fieldTypeLabel("DATE", t)).toBe("guestlists.types.DATE");
    expect(fieldTypeLabel("SELECT", t)).toBe("guestlists.types.SELECT");
    expect(fieldTypeLabel("MULTI_SELECT", t)).toBe(
      "guestlists.types.MULTI_SELECT",
    );
    expect(fieldTypeLabel("CHECKBOX", t)).toBe("guestlists.types.CHECKBOX");
  });
});

describe("customFieldOptionCount", () => {
  it("counts parsed select options and ignores null option lists", () => {
    expect(
      customFieldOptionCount(
        buildField({
          options: [
            { value: "wine", label: "Wine" },
            { value: "beer", label: "Beer" },
          ] as unknown as CustomFieldRecord["options"],
        }),
      ),
    ).toBe(2);
    expect(customFieldOptionCount(buildField({ options: null }))).toBe(0);
  });
});

describe("defaultValuePlaceholder", () => {
  it("returns the type-specific placeholder for SELECT family", () => {
    expect(defaultValuePlaceholder("SELECT", t)).toBe(
      "guestlists.placeholders.selectDefault",
    );
    expect(defaultValuePlaceholder("MULTI_SELECT", t)).toBe(
      "guestlists.placeholders.multiSelectDefault",
    );
    expect(defaultValuePlaceholder("CHECKBOX", t)).toBe(
      "guestlists.placeholders.checkboxDefault",
    );
  });

  it("falls back to the generic placeholder for free-text types", () => {
    expect(defaultValuePlaceholder("TEXT", t)).toBe(
      "guestlists.placeholders.defaultValue",
    );
    expect(defaultValuePlaceholder("NUMBER", t)).toBe(
      "guestlists.placeholders.defaultValue",
    );
  });
});

describe("stringifyDefaultValue", () => {
  it("returns empty string when default is null or undefined", () => {
    expect(stringifyDefaultValue(buildField({ defaultValue: null }))).toBe("");
    expect(
      stringifyDefaultValue(
        buildField({ defaultValue: undefined as unknown as null }),
      ),
    ).toBe("");
  });

  it("maps a SELECT default-value (option value) to its label", () => {
    const field = buildField({
      type: "SELECT",
      options: [
        { value: "wine", label: "Wine" },
        { value: "beer", label: "Beer" },
      ] as unknown as CustomFieldRecord["options"],
      defaultValue: "beer",
    });
    expect(stringifyDefaultValue(field)).toBe("Beer");
  });

  it("joins MULTI_SELECT defaults as a comma-separated label list", () => {
    const field = buildField({
      type: "MULTI_SELECT",
      options: [
        { value: "wine", label: "Wine" },
        { value: "beer", label: "Beer" },
        { value: "water", label: "Water" },
      ] as unknown as CustomFieldRecord["options"],
      defaultValue: ["wine", "water"] as unknown as null,
    });
    expect(stringifyDefaultValue(field)).toBe("Wine, Water");
  });

  it("converts plain scalar defaults via String()", () => {
    expect(
      stringifyDefaultValue(
        buildField({
          type: "NUMBER",
          defaultValue: 42 as unknown as null,
        }),
      ),
    ).toBe("42");
  });
});

describe("fieldToDraft", () => {
  it("maps server record fields onto a draft with empty-string description fallback", () => {
    const field = buildField({
      label: "Diet",
      type: "TEXT",
      description: null,
      required: true,
      sticky: true,
    });
    const draft = fieldToDraft(field);
    expect(draft.label).toBe("Diet");
    expect(draft.type).toBe("TEXT");
    expect(draft.description).toBe("");
    expect(draft.required).toBe(true);
    expect(draft.pinned).toBe(true);
    expect(draft.options).toEqual([]);
  });

  it("hydrates SELECT options and resolves the default-value to its option label", () => {
    const field = buildField({
      type: "SELECT",
      options: [
        { value: "wine", label: "Wine" },
        { value: "beer", label: "Beer" },
      ] as unknown as CustomFieldRecord["options"],
      defaultValue: "wine",
    });
    const draft = fieldToDraft(field);
    expect(draft.type).toBe("SELECT");
    expect(draft.options).toHaveLength(2);
    expect(draft.options[0]?.label).toBe("Wine");
    expect(draft.defaultValue).toBe("Wine");
  });
});

describe("draftToCreateInput", () => {
  it("trims label and description, includes type, omits options for non-select", () => {
    const draft: FieldDraft = {
      label: "  Diet  ",
      type: "TEXT",
      description: "  Notes  ",
      required: false,
      pinned: false,
      portalEditable: false,
      defaultValue: "",
      options: [],
    };
    const input = draftToCreateInput(draft);
    expect(input.label).toBe("Diet");
    expect(input.type).toBe("TEXT");
    expect(input.description).toBe("Notes");
    expect(input.options).toBeNull();
  });

  it("normalizes an empty description to null", () => {
    const draft: FieldDraft = {
      label: "Diet",
      type: "TEXT",
      description: "",
      required: false,
      pinned: false,
      portalEditable: false,
      defaultValue: "",
      options: [],
    };
    expect(draftToCreateInput(draft).description).toBeNull();
  });

  it("serializes SELECT options and resolves the default-value label to its option value", () => {
    const draft: FieldDraft = {
      label: "Drink",
      type: "SELECT",
      description: "",
      required: false,
      pinned: false,
      portalEditable: false,
      defaultValue: "Wine",
      options: [
        { id: "opt_1", label: "Wine", value: "wine" },
        { id: "opt_2", label: "Beer", value: "beer" },
      ],
    };
    const input = draftToCreateInput(draft);
    expect(input.options).toHaveLength(2);
    expect(input.defaultValue).toBe("wine");
  });

  it("carries forward required and sticky flags", () => {
    const draft: FieldDraft = {
      ...emptyFieldDraft(),
      label: "Diet",
      required: true,
      pinned: true,
    };
    const input = draftToCreateInput(draft);
    expect(input.required).toBe(true);
    expect(input.sticky).toBe(true);
  });
});

describe("draftToUpdateInput", () => {
  it("omits the type field (type changes go through create)", () => {
    const draft: FieldDraft = {
      label: "Diet",
      type: "TEXT",
      description: "",
      required: false,
      pinned: false,
      portalEditable: false,
      defaultValue: "",
      options: [],
    };
    const input = draftToUpdateInput(draft);
    expect("type" in input).toBe(false);
    expect(input.label).toBe("Diet");
  });

  it("serializes options for a SELECT update", () => {
    const draft: FieldDraft = {
      label: "Drink",
      type: "SELECT",
      description: "",
      required: false,
      pinned: false,
      portalEditable: false,
      defaultValue: "",
      options: [
        { id: "opt_1", label: "Wine", value: "wine" },
        { id: "opt_2", label: "Beer", value: "beer" },
      ],
    };
    const input = draftToUpdateInput(draft);
    expect(input.options).toHaveLength(2);
  });
});

describe("validateFieldDraft", () => {
  it("flags a missing label", () => {
    const errors = validateFieldDraft(
      { ...emptyFieldDraft(), label: "   " },
      t,
    );
    expect(errors.label).toBe("guestlists.errors.fieldNameRequired");
  });

  it("flags a SELECT field without usable options", () => {
    const errors = validateFieldDraft(
      { ...emptyFieldDraft(), label: "Drink", type: "SELECT" },
      t,
    );
    expect(errors.options).toBe("guestlists.errors.selectOptionsRequired");
  });

  it("does not flag a non-select TEXT draft with a default value", () => {
    const errors = validateFieldDraft(
      {
        ...emptyFieldDraft(),
        label: "Diet",
        type: "TEXT",
        defaultValue: "Vegetarian",
      },
      t,
    );
    expect(errors).toEqual({});
  });

  it("flags a SELECT default-value that does not match any option label", () => {
    const errors = validateFieldDraft(
      {
        ...emptyFieldDraft(),
        label: "Drink",
        type: "SELECT",
        defaultValue: "Champagne",
        options: [{ id: "opt_1", label: "Wine", value: "wine" }],
      },
      t,
    );
    expect(errors.defaultValue).toBe("guestlists.errors.defaultValueInvalid");
  });

  it("flags duplicate option labels in a SELECT draft", () => {
    const errors = validateFieldDraft(
      {
        ...emptyFieldDraft(),
        label: "Drink",
        type: "SELECT",
        options: [
          { id: "opt_1", label: "Wine", value: "wine" },
          { id: "opt_2", label: "Wine", value: "wine_2" },
        ],
      },
      t,
    );
    expect(errors.options).toBe("guestlists.errors.optionNamesUnique");
  });

  it("flags MULTI_SELECT options with blank labels", () => {
    const errors = validateFieldDraft(
      {
        ...emptyFieldDraft(),
        label: "Drinks",
        type: "MULTI_SELECT",
        options: [
          { id: "opt_1", label: "Wine", value: "wine" },
          { id: "opt_2", label: "   ", value: "x" },
        ],
      },
      t,
    );
    expect(errors.options).toBe("guestlists.errors.optionNamesRequired");
  });
});

describe("mapFieldError", () => {
  const appError = (code: AppErrorCode, path?: string[]) =>
    new AppError({ code, message: code, path });

  it("maps CONFLICT to a duplicate-name label error", () => {
    expect(mapFieldError(appError("CONFLICT"), t)).toEqual({
      label: "guestlists.errors.duplicateFieldName",
    });
  });

  it("maps INVALID_INPUT.label to a name-required error", () => {
    expect(mapFieldError(appError("INVALID_INPUT", ["label"]), t)).toEqual({
      label: "guestlists.errors.fieldNameRequired",
    });
  });

  it("maps INVALID_INPUT.options to options-required", () => {
    expect(mapFieldError(appError("INVALID_INPUT", ["options"]), t)).toEqual({
      options: "guestlists.errors.selectOptionsRequired",
    });
  });

  it("maps INVALID_INPUT.defaultValue to a default-value error", () => {
    expect(
      mapFieldError(appError("INVALID_INPUT", ["defaultValue"]), t),
    ).toEqual({ defaultValue: "guestlists.errors.defaultValueInvalid" });
  });

  it("falls back to the generic form error for unknown codes", () => {
    expect(mapFieldError(new Error("unknown"), t)).toEqual({
      form: "guestlists.errors.unknown",
    });
  });
});

describe("fieldDraftResolver", () => {
  it("returns the values and empty errors when the draft is valid", async () => {
    const resolver = fieldDraftResolver(t);
    const draft: FieldDraft = {
      ...emptyFieldDraft(),
      label: "Diet",
      type: "TEXT",
    };
    const result = await resolver(draft, undefined, {
      fields: {},
      shouldUseNativeValidation: false,
    });
    expect(result.values).toEqual(draft);
    expect(result.errors).toEqual({});
  });

  it("converts each validateFieldDraft entry into a manual RHF error", async () => {
    const resolver = fieldDraftResolver(t);
    const draft: FieldDraft = {
      ...emptyFieldDraft(),
      label: "   ",
      type: "SELECT",
    };
    const result = await resolver(draft, undefined, {
      fields: {},
      shouldUseNativeValidation: false,
    });
    expect(result.values).toEqual({});
    expect(result.errors.label).toEqual({
      type: "manual",
      message: "guestlists.errors.fieldNameRequired",
    });
    expect(result.errors.options).toEqual({
      type: "manual",
      message: "guestlists.errors.selectOptionsRequired",
    });
  });
});

describe("applyFieldErrorsToForm", () => {
  it("forwards label/options/defaultValue errors to setError as server errors", () => {
    const setError = vi.fn();
    applyFieldErrorsToForm(
      { setError } as unknown as Parameters<typeof applyFieldErrorsToForm>[0],
      {
        label: "label-msg",
        options: "options-msg",
        defaultValue: "default-msg",
      },
    );
    expect(setError).toHaveBeenCalledWith("label", {
      type: "server",
      message: "label-msg",
    });
    expect(setError).toHaveBeenCalledWith("options", {
      type: "server",
      message: "options-msg",
    });
    expect(setError).toHaveBeenCalledWith("defaultValue", {
      type: "server",
      message: "default-msg",
    });
  });

  it("forwards form errors to the root key", () => {
    const setError = vi.fn();
    applyFieldErrorsToForm(
      { setError } as unknown as Parameters<typeof applyFieldErrorsToForm>[0],
      { form: "form-msg" },
    );
    expect(setError).toHaveBeenCalledWith("root", {
      type: "server",
      message: "form-msg",
    });
  });

  it("does nothing when given an empty errors object", () => {
    const setError = vi.fn();
    applyFieldErrorsToForm(
      { setError } as unknown as Parameters<typeof applyFieldErrorsToForm>[0],
      {},
    );
    expect(setError).not.toHaveBeenCalled();
  });
});
