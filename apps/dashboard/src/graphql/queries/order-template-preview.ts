import { graphql } from "@/lib/graphql";

/** Internal "preview as order" for an order_page template (spec 0032). */
const OrderTemplatePreviewQueryDocument = graphql(`
  query OrderTemplatePreview($templateId: ID!, $orderId: ID!) {
    orderTemplatePreview(templateId: $templateId, orderId: $orderId) {
      status
      message
      model
    }
  }
`);

export const OrderTemplatePreviewQuery = graphql.persisted<
  typeof OrderTemplatePreviewQueryDocument
>("OrderTemplatePreview", OrderTemplatePreviewQueryDocument);

/** Lean order list for pickers (preview-as-order). Requires order.view. */
const OrdersForPickerQueryDocument = graphql(`
  query OrdersForPicker($eventId: ID!) {
    orders(eventId: $eventId) {
      id
      displayCode
      status
      partner {
        id
        name
      }
    }
  }
`);

export const OrdersForPickerQuery = graphql.persisted<
  typeof OrdersForPickerQueryDocument
>("OrdersForPicker", OrdersForPickerQueryDocument);
