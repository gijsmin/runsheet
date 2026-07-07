import { isValidElement } from "react";
import { describe, expect, it } from "vitest";
import { AttachmentRow } from "./attachment-row";

describe("AttachmentRow", () => {
  it("renders the designed file row with filename, metadata, and download link", () => {
    const row = AttachmentRow({
      href: "https://files.example.test/travel.pdf",
      label: "Travel & site map.pdf",
      metadata: "PDF · 1.2 MB",
    });

    expect(isValidElement(row)).toBe(true);
    expect(row.props.href).toBe("https://files.example.test/travel.pdf");
    expect(row.props.download).toBe(true);
    expect(row.props.className).toContain("border");
    expect(row.props.className).toContain("rounded-lg");
    expect(JSON.stringify(row.props.children)).toContain(
      "Travel & site map.pdf",
    );
    expect(JSON.stringify(row.props.children)).toContain("PDF · 1.2 MB");
  });
});
