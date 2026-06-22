export {
  assignedItemsConfigSchema,
  attendeeTableConfigSchema,
  confirmationDetailsConfigSchema,
  credentialSummaryConfigSchema,
  DYNAMIC_BLOCK_CONFIG_SCHEMAS,
  type DynamicBlockKind,
  deadlineNoticeConfigSchema,
  dynamicBlockKinds,
  orderDeadlineConfigSchema,
  orderItemsTableConfigSchema,
  orderSummaryConfigSchema,
  partnerInstructionsConfigSchema,
} from "./templates/block-configs";
export {
  type BlockCapability,
  type BlockDescriptor,
  type BlockKind,
  type BlockRenderContext,
  type FutureBlockKind,
  getBlockDescriptor,
  isBlockAllowedForType,
  listBlocksForType,
  type StaticBlockKind,
  TEMPLATE_BLOCK_REGISTRY,
} from "./templates/block-registry";
export {
  type TemplateContentError,
  type TemplateContentValidationResult,
  validateTemplateContent,
} from "./templates/content-validation";
export {
  type BlockNode,
  type BulletListNode,
  type ButtonNode,
  type ButtonStyle,
  buttonStyleValues,
  type CalloutNode,
  type CalloutTone,
  calloutToneValues,
  type DividerNode,
  type DynamicBlockNode,
  emptyTemplateDocument,
  type FileDownloadNode,
  type HeadingLevel,
  type HeadingNode,
  headingLevelValues,
  type ImageNode,
  type InlineNode,
  type ListItemNode,
  type MapLinkNode,
  type Mark,
  type OrderedListNode,
  type ParagraphNode,
  parseTemplateDocument,
  type StaticButtonKind,
  staticButtonKinds,
  TEMPLATE_DOCUMENT_VERSION,
  type TemplateDocument,
  type TextNode,
  templateDocumentSchema,
  type VariableNode,
  type VariableReference,
} from "./templates/document";
export {
  isTemplateType,
  type TemplateStatus,
  type TemplateType,
  templateStatusInputSchema,
  templateStatusValues,
  templateTypeInputSchema,
  templateTypeValues,
} from "./templates/enums";
export {
  diffTemplateMedia,
  extractTemplateMediaFileIds,
  type TemplateMediaDiff,
} from "./templates/media";
export {
  templateDescriptionSchema,
  templateNameSchema,
} from "./templates/primitives";
export {
  type CreateTemplateInput,
  createTemplateInputSchema,
  type UpdateTemplateInput,
  updateTemplateInputSchema,
} from "./templates/schemas";
export {
  DEFAULT_TEMPLATE_STYLE,
  type PaddingDensity,
  paddingDensityValues,
  parseTemplateStyleConfiguration,
  type TemplateStyleConfiguration,
  templateStyleConfigurationSchema,
} from "./templates/style";
export {
  isVariableAllowedForType,
  listVariablesForType,
  TEMPLATE_VARIABLE_CATALOG,
  type VariableAvailability,
  type VariableCatalogEntry,
  type VariableScope,
} from "./templates/variable-catalog";
