export {
  BLOCK_CAPABILITY_OVERRIDES,
  type BlockCapabilities,
  CATEGORY_DEFAULT_CAPABILITIES,
  resolveBaseBlockCapabilities,
} from "./templates/block-capabilities";
export {
  BLOCK_CATEGORY_BY_KIND,
  type BlockCategory,
  getBlockCategory,
} from "./templates/block-categories";
export {
  type AttendeeDetailsConfig,
  type AttendeeDetailsDensity,
  type AttendeeDetailsField,
  type AttendeeDetailsFieldSource,
  attendeeDetailsConfigSchema,
  attendeeDetailsDensityValues,
  attendeeDetailsFieldSchema,
  attendeeDetailsFieldSourceSchema,
  DYNAMIC_BLOCK_CONFIG_SCHEMAS,
  type DynamicBlockKind,
  deadlineNoticeConfigSchema,
  dynamicBlockKinds,
  eventHeaderConfigSchema,
  getDefaultAttendeeDetailsFields,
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
  type ContainerBlockKind,
  type FutureBlockKind,
  getBlockDescriptor,
  isBlockAllowedForType,
  listBlocksForType,
  type StaticBlockKind,
  TEMPLATE_BLOCK_REGISTRY,
} from "./templates/block-registry";
export {
  type ConditionFieldEntry,
  type ConditionOperator,
  type ConditionOperatorSpec,
  type ConditionSource,
  getConditionFieldEntry,
  getConditionOperatorSpec,
  listConditionFieldsForType,
  TEMPLATE_CONDITION_CATALOG,
} from "./templates/condition-catalog";
export {
  CONDITIONAL_RULE_VERSION,
  type Condition,
  type ConditionalAttrs,
  type ConditionLogic,
  type ConditionMode,
  type ConditionValue,
  type ConditionValueKind,
  conditionalAttrsSchema,
  conditionLogicValues,
  conditionModeValues,
  conditionValueKinds,
  type SectionVisibility,
  sectionVisibilitySchema,
} from "./templates/conditional";
export {
  type TemplateContentError,
  type TemplateContentValidationResult,
  validateTemplateContent,
} from "./templates/content-validation";
export {
  createDefaultDocument,
  DEFAULT_BLOCK_KINDS_BY_TYPE,
} from "./templates/default-blocks";
export {
  type BlockNode,
  type BulletListNode,
  type ButtonAlignment,
  type ButtonNode,
  type ButtonStyle,
  type ButtonVariant,
  type ButtonWidth,
  buttonAlignmentValues,
  buttonStyleValues,
  buttonVariantValues,
  buttonWidthValues,
  type CalloutNode,
  type CalloutTone,
  type ConditionalContentNode,
  calloutToneValues,
  type DividerNode,
  type DynamicBlockNode,
  emptyTemplateDocument,
  type FileDownloadNode,
  type HeadingLevel,
  type HeadingNode,
  headingLevelValues,
  type ImageAlignment,
  type ImageNode,
  type ImageWidthMode,
  type InlineNode,
  imageAlignmentValues,
  imageWidthModeValues,
  type ListItemNode,
  type MapLinkNode,
  type Mark,
  type OrderedListNode,
  type ParagraphNode,
  parseTemplateDocument,
  type SectionNode,
  type StaticButtonKind,
  staticButtonKinds,
  stripRemovedBlockKinds,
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
export { normalizeTemplateDocument } from "./templates/normalize";
export {
  templateDescriptionSchema,
  templateNameSchema,
  templateSubjectSchema,
} from "./templates/primitives";
export {
  listEnforcedRequiredKinds,
  listRequiredBlocks,
  REQUIRED_BLOCKS_BY_TYPE,
  type RequiredBlock,
} from "./templates/required-blocks";
export { isSafeHref } from "./templates/safe-url";
export {
  type CreateTemplateInput,
  createTemplateInputSchema,
  type SetTemplateAssignmentInput,
  setTemplateAssignmentInputSchema,
  type UpdateTemplateInput,
  updateTemplateInputSchema,
} from "./templates/schemas";
export {
  type ContentSpacing,
  contentSpacingValues,
  DEFAULT_TEMPLATE_STYLE,
  mergeTemplateStyleConfiguration,
  type PaddingDensity,
  paddingDensityValues,
  parseTemplateStyleConfiguration,
  type TemplateStyleConfiguration,
  templateStyleConfigurationSchema,
} from "./templates/style";
export {
  getTemplateDefinition,
  listTemplateDefinitions,
  resolveBlockCapabilities,
  TEMPLATE_DEFINITIONS,
  type TemplateContext,
  type TemplateDefinition,
  type TemplateSurface,
} from "./templates/template-definitions";
export {
  collectBlockKinds,
  type TemplateDefinitionError,
  type TemplateDefinitionErrorCode,
  type TemplateDefinitionValidationResult,
  validateAgainstTemplateDefinition,
} from "./templates/validate-template-definition";
export {
  isVariableAllowedForType,
  listVariablesForType,
  TEMPLATE_VARIABLE_CATALOG,
  type VariableAvailability,
  type VariableCatalogEntry,
  type VariableScope,
} from "./templates/variable-catalog";
