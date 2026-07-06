import { Children, isValidElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import type { ResolvedAttendeeDetails } from "../../model";
import { AttendeeDetails } from "./attendee-detail";

const node: ResolvedAttendeeDetails = {
  type: "attendee_details",
  heading: "General information",
  density: "comfortable",
  rows: [
    { label: "Attendee", value: "Kari DuBuque" },
    {
      label: "Assigned Items",
      valueKind: "assigned_items",
      value: [
        "Saturday 16 May",
        "1 × Entrance Ticket",
        "2 × Drink Tokens",
      ].join("\n"),
    },
  ],
};

const classNames = (node: ReactNode): string[] => {
  const out: string[] = [];
  Children.forEach(node, (child) => {
    if (!isValidElement(child)) return;
    if (typeof child.type === "function") {
      const Component = child.type as (props: unknown) => ReactNode;
      out.push(...classNames(Component(child.props)));
      return;
    }
    const props = child.props as { className?: unknown; children?: ReactNode };
    if (typeof props.className === "string") out.push(props.className);
    out.push(...classNames(props.children));
  });
  return out;
};

describe("AttendeeDetails", () => {
  it("uses Tailwind typography utilities for labels and values", () => {
    const classes = classNames(AttendeeDetails({ node }));
    const allClasses = classes.join(" ");

    expect(allClasses).toContain("text-foreground");
    expect(allClasses).toContain("text-muted-foreground");
    expect(allClasses).toContain("font-mono");
    expect(allClasses).toContain("gap-4");
    expect(allClasses).toContain("md:pt-1");
    expect(allClasses).toContain("md:grid-cols-[190px_1fr]");
    expect(allClasses).not.toContain("max-w-prose");
    expect(allClasses).not.toContain("md:w-36");
    expect(allClasses).not.toMatch(/\bb-(text|label|date-label)\b/);
  });
});
