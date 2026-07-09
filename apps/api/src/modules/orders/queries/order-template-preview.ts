import type { QueryResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { loadVisibleTemplate } from "@/modules/templates/helpers/access";
import { requireOrder } from "../helpers/references";
import { renderOrderTemplate } from "../render/render-order-template";

/**
 * Internal "preview as order" for `order_page` templates (spec 0032): renders
 * the selected template with a chosen order's context through the same
 * resolution the 0033 portal uses, minus interactivity — the six functional
 * blocks arrive as typed placeholders the dashboard renders as labeled static
 * stand-ins. Requires `order.view` (the order picker) on top of template
 * visibility.
 */
export const orderTemplatePreviewResolver: NonNullable<
  QueryResolvers["orderTemplatePreview"]
> = async (_parent, { templateId, orderId }, ctx) => {
  requireAuth(ctx);

  const loaded = await loadVisibleTemplate(ctx, templateId);
  if (!loaded) {
    return {
      status: "TEMPLATE_NOT_FOUND",
      model: null,
      subject: null,
      message: "This template no longer exists or has been removed.",
    };
  }
  await requireEventPermission(ctx, {
    workspaceId: loaded.template.workspaceId,
    eventId: loaded.template.eventId,
    requiredKey: "event.view",
  });

  if (loaded.template.type !== "order_page") {
    return {
      status: "UNSUPPORTED_TYPE",
      model: null,
      subject: null,
      message: "Preview as order is only available for order page templates.",
    };
  }

  let order: Awaited<ReturnType<typeof requireOrder>>["order"];
  try {
    const resolved = await requireOrder(ctx, {
      orderId,
      requiredKey: "order.view",
    });
    order = resolved.order;
  } catch {
    return {
      status: "ORDER_NOT_FOUND",
      model: null,
      subject: null,
      message: "We couldn't find that order for this event.",
    };
  }
  if (order.eventId !== loaded.template.eventId) {
    return {
      status: "ORDER_NOT_FOUND",
      model: null,
      subject: null,
      message: "We couldn't find that order for this event.",
    };
  }

  const [event, partner] = await Promise.all([
    ctx.repos.events.findById(order.eventId),
    ctx.repos.partners.findById(order.partnerId),
  ]);
  if (!event || !partner) {
    return {
      status: "UNAVAILABLE",
      model: null,
      subject: null,
      message: "This template can't be previewed right now. Please try again.",
    };
  }

  const result = await renderOrderTemplate({
    repos: ctx.repos,
    storage: ctx.storage,
    template: loaded.template,
    data: { order, partner, event },
  });

  switch (result.status) {
    case "ok":
      return {
        status: "OK",
        model: result.model,
        subject: null,
        message: null,
      };
    case "missing_required_block":
      return {
        status: "MISSING_REQUIRED_BLOCK",
        model: null,
        subject: null,
        message:
          "This template can't be previewed yet — a required section is missing. Add it and try again.",
      };
    default:
      return {
        status: "INVALID_CONTENT",
        model: null,
        subject: null,
        message:
          "This template can't be previewed because some of its content isn't allowed for this template type.",
      };
  }
};
