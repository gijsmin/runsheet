import type {
  CustomField,
  CustomFieldActivityAuditVisibility,
  CustomFieldType,
} from "@runsheet/database";
import { describe, expect, it } from "vitest";
import {
  buildCustomFieldAuditMetadata,
  classifyCustomFieldChange,
  getCustomFieldAuditVisibility,
  redactCustomFieldAuditMetadataForViewer,
  redactCustomFieldAuditPageRows,
  resolveCustomFieldDisplayValue,
} from "./custom-field-audit";

type FieldOverrides = {
  type?: CustomFieldType;
  options?: CustomField["options"];
  activityAuditVisibility?: CustomFieldActivityAuditVisibility;
  label?: string;
  id?: string;
};

const field = (overrides: FieldOverrides = {}) => ({
  id: overrides.id ?? "cf_1",
  label: overrides.label ?? "T-shirt size",
  type: overrides.type ?? ("select" as CustomFieldType),
  options: overrides.options ?? [
    { value: "s", label: "Small", sortOrder: 0 },
    { value: "m", label: "Medium", sortOrder: 1 },
    { value: "l", label: "Large", sortOrder: 2 },
  ],
  activityAuditVisibility:
    overrides.activityAuditVisibility ??
    ("field_and_values" as CustomFieldActivityAuditVisibility),
});

describe("getCustomFieldAuditVisibility", () => {
  it("returns the field's policy", () => {
    expect(
      getCustomFieldAuditVisibility(field({ activityAuditVisibility: "none" })),
    ).toBe("none");
  });
});

describe("resolveCustomFieldDisplayValue", () => {
  it("maps select option value to its label, never the id", () => {
    expect(resolveCustomFieldDisplayValue(field({ type: "select" }), "l")).toBe(
      "Large",
    );
  });

  it("joins multi_select labels", () => {
    expect(
      resolveCustomFieldDisplayValue(field({ type: "multi_select" }), [
        "s",
        "l",
      ]),
    ).toBe("Small, Large");
  });

  it("falls back to the raw id for an unknown option", () => {
    expect(
      resolveCustomFieldDisplayValue(field({ type: "select" }), "unknown"),
    ).toBe("unknown");
  });

  it("renders checkbox booleans as Yes/No", () => {
    expect(
      resolveCustomFieldDisplayValue(field({ type: "checkbox" }), true),
    ).toBe("Yes");
    expect(
      resolveCustomFieldDisplayValue(field({ type: "checkbox" }), false),
    ).toBe("No");
  });

  it("keeps date as the stable YYYY-MM-DD string and stringifies number", () => {
    expect(
      resolveCustomFieldDisplayValue(field({ type: "date" }), "2026-06-04"),
    ).toBe("2026-06-04");
    expect(resolveCustomFieldDisplayValue(field({ type: "number" }), 42)).toBe(
      "42",
    );
  });

  it("returns the trimmed raw string for text-like fields", () => {
    expect(
      resolveCustomFieldDisplayValue(field({ type: "text" }), "  hi  "),
    ).toBe("hi");
  });

  it("returns null for empty/null/blank/empty-array values", () => {
    expect(
      resolveCustomFieldDisplayValue(field({ type: "text" }), ""),
    ).toBeNull();
    expect(
      resolveCustomFieldDisplayValue(field({ type: "text" }), null),
    ).toBeNull();
    expect(
      resolveCustomFieldDisplayValue(field({ type: "multi_select" }), []),
    ).toBeNull();
  });
});

describe("classifyCustomFieldChange", () => {
  it("treats undefined/null/blank/empty-array as the same empty (no noise)", () => {
    expect(classifyCustomFieldChange(undefined, null)).toBeNull();
    expect(classifyCustomFieldChange("", undefined)).toBeNull();
    expect(classifyCustomFieldChange(null, "")).toBeNull();
    expect(classifyCustomFieldChange([], null)).toBeNull();
  });

  it("classifies empty -> value as added", () => {
    expect(classifyCustomFieldChange(null, "m")).toBe("added");
  });

  it("classifies value -> empty as cleared", () => {
    expect(classifyCustomFieldChange("m", null)).toBe("cleared");
  });

  it("classifies value -> different value as changed", () => {
    expect(classifyCustomFieldChange("m", "l")).toBe("changed");
  });

  it("returns null for an unchanged value (order-insensitive arrays)", () => {
    expect(classifyCustomFieldChange("m", "m")).toBeNull();
    expect(classifyCustomFieldChange(["a", "b"], ["b", "a"])).toBeNull();
  });
});

describe("buildCustomFieldAuditMetadata", () => {
  it("records nothing for a `none` policy", () => {
    expect(
      buildCustomFieldAuditMetadata({
        field: field({ activityAuditVisibility: "none" }),
        oldValue: "m",
        newValue: "l",
      }),
    ).toBeNull();
  });

  it("records nothing for a no-op change", () => {
    expect(
      buildCustomFieldAuditMetadata({
        field: field(),
        oldValue: "m",
        newValue: "m",
      }),
    ).toBeNull();
  });

  it("omits values for a `field_only` policy", () => {
    const built = buildCustomFieldAuditMetadata({
      field: field({ activityAuditVisibility: "field_only" }),
      oldValue: "m",
      newValue: "l",
    });
    expect(built?.audit).toMatchObject({
      field_id: "cf_1",
      field_label: "T-shirt size",
      field_type: "select",
      audit_visibility: "field_only",
      change_kind: "changed",
    });
    expect(built?.audit).not.toHaveProperty("old_display_value");
    expect(built?.audit).not.toHaveProperty("new_display_value");
  });

  it("records display labels (not ids) for a `field_and_values` select change", () => {
    const built = buildCustomFieldAuditMetadata({
      field: field(),
      oldValue: "m",
      newValue: "l",
    });
    expect(built?.audit.old_display_value).toBe("Medium");
    expect(built?.audit.new_display_value).toBe("Large");
    expect(JSON.stringify(built?.audit)).not.toContain('"m"');
    expect(JSON.stringify(built?.audit)).not.toContain('"l"');
  });
});

describe("redactCustomFieldAuditMetadataForViewer", () => {
  const withValues = {
    audit: {
      field_id: "cf_1",
      field_label: "T-shirt size",
      field_type: "select",
      audit_visibility: "field_and_values",
      change_kind: "changed",
      old_display_value: "Medium",
      new_display_value: "Large",
    },
  };

  it("returns the metadata unchanged when the viewer may see values", () => {
    expect(redactCustomFieldAuditMetadataForViewer(withValues, true)).toBe(
      withValues,
    );
  });

  it("strips display values and flags redaction when the viewer may not", () => {
    const redacted = redactCustomFieldAuditMetadataForViewer(withValues, false);
    const audit = redacted.audit as Record<string, unknown>;
    expect(audit).not.toHaveProperty("old_display_value");
    expect(audit).not.toHaveProperty("new_display_value");
    expect(audit.values_redacted).toBe(true);
    expect(audit.field_label).toBe("T-shirt size");
    expect(JSON.stringify(redacted)).not.toContain("Medium");
    expect(JSON.stringify(redacted)).not.toContain("Large");
  });

  it("leaves field-only metadata untouched (nothing to redact)", () => {
    const fieldOnly = {
      audit: { field_id: "cf_1", field_label: "X", change_kind: "changed" },
    };
    expect(redactCustomFieldAuditMetadataForViewer(fieldOnly, false)).toBe(
      fieldOnly,
    );
  });
});

describe("redactCustomFieldAuditPageRows", () => {
  const customFieldRow = (eventId: string | null) => ({
    type: "attendee.custom_field_value_updated",
    eventId,
    metadata: {
      audit: {
        field_label: "Diet",
        change_kind: "changed",
        old_display_value: "Veg",
        new_display_value: "Vegan",
      },
    },
  });

  it("redacts only events the viewer cannot see field values for, and passes other rows through", async () => {
    const rows = [
      customFieldRow("evt_visible"),
      customFieldRow("evt_hidden"),
      {
        type: "attendee.updated",
        eventId: "evt_hidden",
        metadata: { name: {} },
      },
    ];
    const result = await redactCustomFieldAuditPageRows(rows, (eventId) =>
      Promise.resolve(eventId === "evt_visible"),
    );
    const auditOf = (metadata: Record<string, unknown> | undefined) =>
      (metadata as { audit?: Record<string, unknown> } | undefined)?.audit;
    expect(auditOf(result[0]?.metadata)?.new_display_value).toBe("Vegan");
    expect(auditOf(result[1]?.metadata)?.values_redacted).toBe(true);
    // Non custom-field rows are never touched.
    expect(result[2]).toBe(rows[2]);
  });

  it("resolves the permission once per distinct event", async () => {
    const seen: string[] = [];
    await redactCustomFieldAuditPageRows(
      [customFieldRow("evt_a"), customFieldRow("evt_a")],
      (eventId) => {
        seen.push(eventId);
        return Promise.resolve(true);
      },
    );
    expect(seen).toEqual(["evt_a"]);
  });
});
