// The inline-edit primitives moved to the shared `@/components/inline-edit`
// module (now reused by partners). This barrel keeps the attendee import paths
// stable.
export {
  InlineEditableField,
  InlineEditableSelect,
  InlineEditableText,
  useInlineEdit,
} from "@/components/inline-edit";
