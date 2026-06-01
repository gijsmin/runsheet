/**
 * Typed UI data for repeated marketing sections. Paraglide message functions aren't a
 * data structure, so order / icons / featured-flags live here and reference the message
 * functions directly. Components call them (`item.title()`) at render time, where the
 * ambient locale (URL/ALS) resolves the right language — no locale argument needed.
 */
import { m } from "@runsheet/i18n2/messages";
import {
  ApprovalsIcon,
  BriefingsIcon,
  CheckinIcon,
  GuestlistsIcon,
  ItemsIcon,
  PartnerOrdersIcon,
} from "@/components/site/icons";

export const audiences = [
  m.web_audience_organizers,
  m.web_audience_agencies,
  m.web_audience_venues,
  m.web_audience_festivals,
] as const;

export const trustPills = [
  m.web_trust_pill_roles,
  m.web_trust_pill_history,
  m.web_trust_pill_isolation,
] as const;

export const featureItems = [
  {
    Icon: GuestlistsIcon,
    title: m.web_feature_guestlists_title,
    body: m.web_feature_guestlists_body,
  },
  {
    Icon: PartnerOrdersIcon,
    title: m.web_feature_partner_orders_title,
    body: m.web_feature_partner_orders_body,
  },
  {
    Icon: ItemsIcon,
    title: m.web_feature_items_title,
    body: m.web_feature_items_body,
  },
  {
    Icon: ApprovalsIcon,
    title: m.web_feature_approvals_title,
    body: m.web_feature_approvals_body,
  },
  {
    Icon: BriefingsIcon,
    title: m.web_feature_briefings_title,
    body: m.web_feature_briefings_body,
  },
  {
    Icon: CheckinIcon,
    title: m.web_feature_checkin_title,
    body: m.web_feature_checkin_body,
  },
] as const;

export const pricingCards = [
  {
    featured: true,
    name: m.web_pricing_free_name,
    blurb: m.web_pricing_free_blurb,
  },
  {
    featured: false,
    name: m.web_pricing_pro_name,
    blurb: m.web_pricing_pro_blurb,
  },
  {
    featured: false,
    name: m.web_pricing_scale_name,
    blurb: m.web_pricing_scale_blurb,
  },
] as const;
