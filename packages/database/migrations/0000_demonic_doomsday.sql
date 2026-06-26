CREATE TYPE "public"."actor_type" AS ENUM('user', 'system', 'partner_contact');--> statement-breakpoint
CREATE TYPE "public"."assigned_item_status" AS ENUM('pending', 'approved', 'declined', 'revoked');--> statement-breakpoint
CREATE TYPE "public"."assignment_mode" AS ENUM('use_template', 'disabled');--> statement-breakpoint
CREATE TYPE "public"."attendee_source" AS ENUM('internal', 'order_portal');--> statement-breakpoint
CREATE TYPE "public"."attendee_status" AS ENUM('pending', 'approved', 'declined');--> statement-breakpoint
CREATE TYPE "public"."custom_field_activity_audit_visibility" AS ENUM('none', 'field_only', 'field_and_values');--> statement-breakpoint
CREATE TYPE "public"."custom_field_status" AS ENUM('active', 'archived');--> statement-breakpoint
CREATE TYPE "public"."custom_field_type" AS ENUM('text', 'long_text', 'email', 'phone', 'number', 'date', 'select', 'multi_select', 'checkbox');--> statement-breakpoint
CREATE TYPE "public"."email_outbox_status" AS ENUM('queued', 'processing', 'sent', 'failed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."email_provider" AS ENUM('resend', 'capture');--> statement-breakpoint
CREATE TYPE "public"."event_status" AS ENUM('draft', 'active', 'archived');--> statement-breakpoint
CREATE TYPE "public"."file_kind" AS ENUM('workspace_logo', 'event_image', 'user_avatar', 'template_media');--> statement-breakpoint
CREATE TYPE "public"."file_status" AS ENUM('pending', 'uploaded', 'failed');--> statement-breakpoint
CREATE TYPE "public"."guestlist_status" AS ENUM('active', 'archived');--> statement-breakpoint
CREATE TYPE "public"."issue_source" AS ENUM('check_in', 'internal', 'portal_download', 'briefing_page_download');--> statement-breakpoint
CREATE TYPE "public"."item_applies_to_mode" AS ENUM('specific_dates', 'not_date_specific');--> statement-breakpoint
CREATE TYPE "public"."item_assignment_scope" AS ENUM('attendees', 'orders', 'attendees_and_orders', 'operational');--> statement-breakpoint
CREATE TYPE "public"."item_category" AS ENUM('access', 'voucher', 'logistics', 'equipment', 'merch', 'other');--> statement-breakpoint
CREATE TYPE "public"."item_quantity_limit_mode" AS ENUM('unlimited', 'total', 'per_date');--> statement-breakpoint
CREATE TYPE "public"."item_status" AS ENUM('active', 'archived');--> statement-breakpoint
CREATE TYPE "public"."partner_contact_status" AS ENUM('active', 'archived');--> statement-breakpoint
CREATE TYPE "public"."partner_status" AS ENUM('active', 'archived');--> statement-breakpoint
CREATE TYPE "public"."partner_type" AS ENUM('artist', 'agency', 'crew_company', 'supplier', 'sponsor', 'press', 'security', 'hospitality', 'volunteer_organization', 'other');--> statement-breakpoint
CREATE TYPE "public"."role_scope" AS ENUM('workspace', 'event');--> statement-breakpoint
CREATE TYPE "public"."template_status" AS ENUM('active', 'archived');--> statement-breakpoint
CREATE TYPE "public"."template_type" AS ENUM('briefing_page', 'order_page', 'attendee_email', 'order_email');--> statement-breakpoint
CREATE TYPE "public"."user_language" AS ENUM('en');--> statement-breakpoint
CREATE TYPE "public"."workspace_membership_status" AS ENUM('active', 'removed');--> statement-breakpoint
CREATE TYPE "public"."workspace_start_of_week" AS ENUM('sunday', 'monday');--> statement-breakpoint
CREATE TABLE "activity_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"event_id" uuid,
	"actor_type" text NOT NULL,
	"actor_user_id" uuid,
	"actor_label" text,
	"type" text NOT NULL,
	"summary" text NOT NULL,
	"target_type" text NOT NULL,
	"target_id" text NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assigned_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"attendee_id" uuid NOT NULL,
	"item_id" uuid NOT NULL,
	"event_date_id" uuid,
	"status" "assigned_item_status" DEFAULT 'approved' NOT NULL,
	"created_by" uuid,
	"issued_at" timestamp with time zone,
	"issued_by_actor_type" "actor_type",
	"issued_by_actor_id" uuid,
	"issue_source" "issue_source",
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attendee_custom_field_values" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"attendee_id" uuid NOT NULL,
	"custom_field_id" uuid NOT NULL,
	"value" jsonb,
	"created_by" uuid,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attendee_dates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"attendee_id" uuid NOT NULL,
	"event_date_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attendee_remarks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"attendee_id" uuid NOT NULL,
	"body" text NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attendees" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"guestlist_id" uuid NOT NULL,
	"source" "attendee_source" DEFAULT 'internal' NOT NULL,
	"display_number" integer NOT NULL,
	"name" text NOT NULL,
	"email" text,
	"status" "attendee_status" DEFAULT 'approved' NOT NULL,
	"access_key" varchar(24) NOT NULL,
	"accessed_at" timestamp with time zone,
	"access_count" integer DEFAULT 0 NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auth_identities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"provider" text NOT NULL,
	"provider_account_id" text NOT NULL,
	"email" text,
	"password_hash" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "auth_identities_password_hash_check" CHECK ("auth_identities"."provider" <> 'password' OR "auth_identities"."password_hash" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "auth_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"refresh_token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"user_agent" text,
	"ip_address" text,
	"city" text,
	"country" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "billing_action_outbox" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"action_type" text NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"stripe_subscription_id" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_retry_at" timestamp with time zone DEFAULT now() NOT NULL,
	"locked_at" timestamp with time zone,
	"locked_by" text,
	"last_error_redacted" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"processed_at" timestamp with time zone,
	CONSTRAINT "billing_action_outbox_status_check" CHECK (status IN ('pending', 'processing', 'processed', 'failed', 'exhausted')),
	CONSTRAINT "billing_action_outbox_attempts_check" CHECK ("billing_action_outbox"."attempts" >= 0),
	CONSTRAINT "billing_action_outbox_payload_check" CHECK (jsonb_typeof("billing_action_outbox"."payload") = 'object')
);
--> statement-breakpoint
CREATE TABLE "check_ins" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"event_date_id" uuid,
	"attendee_id" uuid NOT NULL,
	"checked_in_at" timestamp with time zone DEFAULT now() NOT NULL,
	"checked_in_by_actor_type" "actor_type",
	"checked_in_by_actor_id" uuid,
	"undone_at" timestamp with time zone,
	"undone_by_actor_type" "actor_type",
	"undone_by_actor_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "custom_fields" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"guestlist_id" uuid NOT NULL,
	"label" text NOT NULL,
	"key" text NOT NULL,
	"type" "custom_field_type" NOT NULL,
	"required" boolean DEFAULT false NOT NULL,
	"sticky" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"description" text,
	"options" jsonb,
	"default_value" jsonb,
	"portal_editable" boolean DEFAULT false NOT NULL,
	"status" "custom_field_status" DEFAULT 'active' NOT NULL,
	"activity_audit_visibility" "custom_field_activity_audit_visibility" DEFAULT 'field_and_values' NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	"archived_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "custom_fields_options_array_check" CHECK ("custom_fields"."options" IS NULL OR jsonb_typeof("custom_fields"."options") = 'array')
);
--> statement-breakpoint
CREATE TABLE "email_change_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"old_email" text NOT NULL,
	"new_email" text NOT NULL,
	"token_hash" varchar(24) NOT NULL,
	"cancel_token_hash" varchar(24) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"consumed_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	"superseded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "email_change_requests_terminal_state_check" CHECK ((CASE WHEN "email_change_requests"."consumed_at" IS NULL THEN 0 ELSE 1 END
         + CASE WHEN "email_change_requests"."cancelled_at" IS NULL THEN 0 ELSE 1 END
         + CASE WHEN "email_change_requests"."superseded_at" IS NULL THEN 0 ELSE 1 END) <= 1)
);
--> statement-breakpoint
CREATE TABLE "email_outbox" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"template_key" varchar(120) NOT NULL,
	"template_version" integer NOT NULL,
	"recipient_email" text NOT NULL,
	"recipient_hash" varchar(64) NOT NULL,
	"from_address" text NOT NULL,
	"reply_to" text,
	"subject" text,
	"html" text,
	"text" text,
	"provider" "email_provider",
	"provider_message_id" text,
	"status" "email_outbox_status" DEFAULT 'queued' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"max_attempts" integer DEFAULT 5 NOT NULL,
	"next_attempt_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_error_code" varchar(40),
	"last_error_redacted" text,
	"locked_at" timestamp with time zone,
	"locked_by" varchar(64),
	"dedupe_key" varchar(128),
	"metadata" jsonb,
	"sent_at" timestamp with time zone,
	"failed_at" timestamp with time zone,
	"body_purge_at" timestamp with time zone,
	"body_purged_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "email_preferences" (
	"user_id" uuid NOT NULL,
	"email_type" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "email_preferences_user_type_pk" PRIMARY KEY("user_id","email_type")
);
--> statement-breakpoint
CREATE TABLE "email_verifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" varchar(24) NOT NULL,
	"email" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"consumed_at" timestamp with time zone,
	"superseded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "email_verifications_consumed_or_superseded_check" CHECK ("email_verifications"."consumed_at" IS NULL OR "email_verifications"."superseded_at" IS NULL)
);
--> statement-breakpoint
CREATE TABLE "event_dates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"name" text,
	"is_show_day" boolean DEFAULT false NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "event_dates_window_check" CHECK ("event_dates"."ends_at" > "event_dates"."starts_at")
);
--> statement-breakpoint
CREATE TABLE "event_memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"workspace_membership_id" uuid NOT NULL,
	"role_id" uuid NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"image_file_id" uuid,
	"description" text,
	"location" text,
	"timezone" text NOT NULL,
	"status" "event_status" DEFAULT 'draft' NOT NULL,
	"archived_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	"created_by" uuid,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "files" (
	"id" uuid PRIMARY KEY NOT NULL,
	"workspace_id" uuid,
	"event_id" uuid,
	"user_id" uuid,
	"kind" "file_kind" NOT NULL,
	"status" "file_status" DEFAULT 'pending' NOT NULL,
	"storage_provider" text NOT NULL,
	"bucket" text NOT NULL,
	"storage_key" text NOT NULL,
	"name" text NOT NULL,
	"mime_type" text,
	"size_bytes" integer,
	"uploaded_by" uuid,
	"upload_expires_at" timestamp with time zone NOT NULL,
	"completed_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	"storage_deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "files_kind_scope_check" CHECK ((
        "files"."kind" = 'workspace_logo'
        AND "files"."workspace_id" IS NOT NULL
        AND "files"."event_id" IS NULL
        AND "files"."user_id" IS NULL
      ) OR (
        "files"."kind" = 'event_image'
        AND "files"."workspace_id" IS NOT NULL
        AND "files"."event_id" IS NOT NULL
        AND "files"."user_id" IS NULL
      ) OR (
        "files"."kind" = 'user_avatar'
        AND "files"."user_id" IS NOT NULL
        AND "files"."workspace_id" IS NULL
        AND "files"."event_id" IS NULL
      ) OR (
        "files"."kind"::text = 'template_media'
        AND "files"."workspace_id" IS NOT NULL
        AND "files"."event_id" IS NOT NULL
        AND "files"."user_id" IS NULL
      )),
	CONSTRAINT "files_uploaded_metadata_check" CHECK ("files"."status" <> 'uploaded' OR (
        "files"."mime_type" IS NOT NULL
        AND "files"."size_bytes" IS NOT NULL
        AND "files"."size_bytes" > 0
      )),
	CONSTRAINT "files_positive_size_check" CHECK ("files"."size_bytes" IS NULL OR "files"."size_bytes" > 0),
	CONSTRAINT "files_completed_status_check" CHECK ("files"."completed_at" IS NULL OR "files"."status" = 'uploaded'),
	CONSTRAINT "files_storage_deleted_product_deleted_check" CHECK ("files"."storage_deleted_at" IS NULL OR "files"."deleted_at" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "guestlists" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"code_prefix" text NOT NULL,
	"description" text,
	"color" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"status" "guestlist_status" DEFAULT 'active' NOT NULL,
	"briefing_template_id" uuid,
	"created_by" uuid,
	"updated_by" uuid,
	"archived_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "item_date_limits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"item_id" uuid NOT NULL,
	"event_date_id" uuid NOT NULL,
	"limit" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "item_date_limits_limit_positive_check" CHECK ("item_date_limits"."limit" > 0)
);
--> statement-breakpoint
CREATE TABLE "item_dates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"item_id" uuid NOT NULL,
	"event_date_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "item_guestlists" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"item_id" uuid NOT NULL,
	"guestlist_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"category" "item_category" NOT NULL,
	"applies_to_mode" "item_applies_to_mode" NOT NULL,
	"assignment_scope" "item_assignment_scope",
	"quantity_limit_mode" "item_quantity_limit_mode",
	"quantity_limit" integer,
	"color" text,
	"icon" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"status" "item_status" DEFAULT 'active' NOT NULL,
	"archived_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	"created_by" uuid,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "items_quantity_limit_positive_check" CHECK ("items"."quantity_limit" IS NULL OR "items"."quantity_limit" > 0)
);
--> statement-breakpoint
CREATE TABLE "oauth_states" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider" text NOT NULL,
	"state_hash" varchar(64) NOT NULL,
	"nonce_hash" varchar(64) NOT NULL,
	"intent" text NOT NULL,
	"user_id" uuid,
	"invitation_token_hash" varchar(24),
	"redirect_path" text,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "oauth_states_intent_check" CHECK ("oauth_states"."intent" IN ('sign_in', 'link', 'invitation_accept')),
	CONSTRAINT "oauth_states_link_user_check" CHECK ("oauth_states"."intent" <> 'link' OR "oauth_states"."user_id" IS NOT NULL),
	CONSTRAINT "oauth_states_invitation_token_check" CHECK ("oauth_states"."intent" <> 'invitation_accept' OR "oauth_states"."invitation_token_hash" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "partner_contacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"partner_id" uuid NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text,
	"email" text,
	"phone" text,
	"role" text,
	"notes" text,
	"is_primary" boolean DEFAULT false NOT NULL,
	"status" "partner_contact_status" DEFAULT 'active' NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	"archived_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "partners" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"name" text NOT NULL,
	"type" "partner_type" NOT NULL,
	"status" "partner_status" DEFAULT 'active' NOT NULL,
	"website" text,
	"email_domain" text,
	"phone" text,
	"notes" text,
	"created_by" uuid,
	"updated_by" uuid,
	"archived_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "password_resets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" varchar(24) NOT NULL,
	"ip_address" text,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"superseded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "password_resets_consumed_or_superseded_check" CHECK ("password_resets"."consumed_at" IS NULL OR "password_resets"."superseded_at" IS NULL)
);
--> statement-breakpoint
CREATE TABLE "related_attendees" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"attendee_id" uuid NOT NULL,
	"related_attendee_id" uuid NOT NULL,
	"relation_type" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "related_attendees_not_self_check" CHECK ("related_attendees"."attendee_id" <> "related_attendees"."related_attendee_id")
);
--> statement-breakpoint
CREATE TABLE "roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid,
	"scope" "role_scope" NOT NULL,
	"key" text,
	"name" text NOT NULL,
	"description" text,
	"permissions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_system" boolean DEFAULT false NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "roles_permissions_array_check" CHECK (jsonb_typeof("roles"."permissions") = 'array'),
	CONSTRAINT "roles_system_custom_shape_check" CHECK ((
        "roles"."is_system" = true
        AND "roles"."workspace_id" IS NULL
        AND "roles"."key" IS NOT NULL
      ) OR (
        "roles"."is_system" = false
        AND "roles"."workspace_id" IS NOT NULL
        AND "roles"."key" IS NULL
      ))
);
--> statement-breakpoint
CREATE TABLE "stripe_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"stripe_event_id" text NOT NULL,
	"event_type" text NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"processed_at" timestamp with time zone,
	"processing_status" text DEFAULT 'pending' NOT NULL,
	"error_message_redacted" text,
	CONSTRAINT "stripe_events_status_check" CHECK (processing_status IN ('pending', 'processed', 'failed'))
);
--> statement-breakpoint
CREATE TABLE "template_assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"template_type" "template_type" NOT NULL,
	"guestlist_id" uuid,
	"segment_id" uuid,
	"mode" "assignment_mode" DEFAULT 'use_template' NOT NULL,
	"template_id" uuid,
	"created_by" uuid,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "template_assignments_segment_requires_guestlist_check" CHECK ("template_assignments"."segment_id" IS NULL OR "template_assignments"."guestlist_id" IS NOT NULL),
	CONSTRAINT "template_assignments_mode_template_check" CHECK (("template_assignments"."mode"::text = 'use_template') = ("template_assignments"."template_id" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"type" "template_type" NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"content" jsonb NOT NULL,
	"style_configuration" jsonb,
	"status" "template_status" DEFAULT 'active' NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	"archived_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"first_name" text,
	"last_name" text,
	"avatar_file_id" uuid,
	"language" "user_language" DEFAULT 'en' NOT NULL,
	"timezone" text,
	"email_verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workspace_billing" (
	"workspace_id" uuid PRIMARY KEY NOT NULL,
	"plan_key" text DEFAULT 'free' NOT NULL,
	"billing_interval" text,
	"stripe_customer_id" text,
	"stripe_subscription_id" text,
	"subscription_status" text DEFAULT 'free' NOT NULL,
	"current_period_end" timestamp with time zone,
	"cancel_at_period_end" boolean DEFAULT false NOT NULL,
	"over_limit" boolean DEFAULT false NOT NULL,
	"last_synced_at" timestamp with time zone,
	"last_stripe_event_at" timestamp with time zone,
	"billing_email" text,
	"payment_method_brand" text,
	"payment_method_last4" text,
	"payment_method_exp_month" integer,
	"payment_method_exp_year" integer,
	"next_payment_attempt_at" timestamp with time zone,
	"billing_summary_synced_at" timestamp with time zone,
	"pending_plan_key" text,
	"pending_interval" text,
	"pending_effective_at" timestamp with time zone,
	"stripe_subscription_schedule_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "workspace_billing_plan_key_check" CHECK (plan_key IN ('free', 'pro', 'scale', 'enterprise')),
	CONSTRAINT "workspace_billing_interval_check" CHECK (billing_interval IS NULL OR billing_interval IN ('monthly', 'yearly')),
	CONSTRAINT "workspace_billing_subscription_status_check" CHECK (subscription_status IN ('free', 'trialing', 'active', 'past_due', 'canceled', 'unpaid', 'incomplete')),
	CONSTRAINT "workspace_billing_pending_plan_key_check" CHECK (pending_plan_key IS NULL OR pending_plan_key IN ('free', 'pro', 'scale', 'enterprise')),
	CONSTRAINT "workspace_billing_pending_interval_check" CHECK (pending_interval IS NULL OR pending_interval IN ('monthly', 'yearly'))
);
--> statement-breakpoint
CREATE TABLE "workspace_invitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"email" text NOT NULL,
	"role_id" uuid NOT NULL,
	"token_hash" varchar(24) NOT NULL,
	"invited_by" uuid NOT NULL,
	"event_grants" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_at" timestamp with time zone,
	"accepted_by" uuid,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "workspace_invitations_event_grants_array_check" CHECK (jsonb_typeof("workspace_invitations"."event_grants") = 'array')
);
--> statement-breakpoint
CREATE TABLE "workspace_memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role_id" uuid NOT NULL,
	"status" "workspace_membership_status" NOT NULL,
	"title" varchar(80),
	"invited_by" uuid,
	"joined_at" timestamp with time zone NOT NULL,
	"removed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workspaces" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"logo_file_id" uuid,
	"default_timezone" text,
	"default_locale" text,
	"start_of_week" "workspace_start_of_week",
	"deactivated_at" timestamp with time zone,
	"deactivated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "activity_log" ADD CONSTRAINT "activity_log_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_log" ADD CONSTRAINT "activity_log_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_log" ADD CONSTRAINT "activity_log_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assigned_items" ADD CONSTRAINT "assigned_items_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assigned_items" ADD CONSTRAINT "assigned_items_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assigned_items" ADD CONSTRAINT "assigned_items_attendee_id_attendees_id_fk" FOREIGN KEY ("attendee_id") REFERENCES "public"."attendees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assigned_items" ADD CONSTRAINT "assigned_items_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assigned_items" ADD CONSTRAINT "assigned_items_event_date_id_event_dates_id_fk" FOREIGN KEY ("event_date_id") REFERENCES "public"."event_dates"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assigned_items" ADD CONSTRAINT "assigned_items_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendee_custom_field_values" ADD CONSTRAINT "attendee_custom_field_values_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendee_custom_field_values" ADD CONSTRAINT "attendee_custom_field_values_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendee_custom_field_values" ADD CONSTRAINT "attendee_custom_field_values_attendee_id_attendees_id_fk" FOREIGN KEY ("attendee_id") REFERENCES "public"."attendees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendee_custom_field_values" ADD CONSTRAINT "attendee_custom_field_values_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendee_custom_field_values" ADD CONSTRAINT "attendee_custom_field_values_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendee_custom_field_values" ADD CONSTRAINT "attendee_custom_field_values_custom_field_fk" FOREIGN KEY ("custom_field_id") REFERENCES "public"."custom_fields"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendee_dates" ADD CONSTRAINT "attendee_dates_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendee_dates" ADD CONSTRAINT "attendee_dates_attendee_id_attendees_id_fk" FOREIGN KEY ("attendee_id") REFERENCES "public"."attendees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendee_dates" ADD CONSTRAINT "attendee_dates_event_date_id_event_dates_id_fk" FOREIGN KEY ("event_date_id") REFERENCES "public"."event_dates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendee_remarks" ADD CONSTRAINT "attendee_remarks_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendee_remarks" ADD CONSTRAINT "attendee_remarks_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendee_remarks" ADD CONSTRAINT "attendee_remarks_attendee_id_attendees_id_fk" FOREIGN KEY ("attendee_id") REFERENCES "public"."attendees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendee_remarks" ADD CONSTRAINT "attendee_remarks_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendee_remarks" ADD CONSTRAINT "attendee_remarks_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendees" ADD CONSTRAINT "attendees_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendees" ADD CONSTRAINT "attendees_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendees" ADD CONSTRAINT "attendees_guestlist_id_guestlists_id_fk" FOREIGN KEY ("guestlist_id") REFERENCES "public"."guestlists"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendees" ADD CONSTRAINT "attendees_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendees" ADD CONSTRAINT "attendees_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth_identities" ADD CONSTRAINT "auth_identities_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth_sessions" ADD CONSTRAINT "auth_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "billing_action_outbox" ADD CONSTRAINT "billing_action_outbox_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "check_ins" ADD CONSTRAINT "check_ins_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "check_ins" ADD CONSTRAINT "check_ins_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "check_ins" ADD CONSTRAINT "check_ins_event_date_id_event_dates_id_fk" FOREIGN KEY ("event_date_id") REFERENCES "public"."event_dates"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "check_ins" ADD CONSTRAINT "check_ins_attendee_id_attendees_id_fk" FOREIGN KEY ("attendee_id") REFERENCES "public"."attendees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "custom_fields" ADD CONSTRAINT "custom_fields_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "custom_fields" ADD CONSTRAINT "custom_fields_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "custom_fields" ADD CONSTRAINT "custom_fields_guestlist_id_guestlists_id_fk" FOREIGN KEY ("guestlist_id") REFERENCES "public"."guestlists"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "custom_fields" ADD CONSTRAINT "custom_fields_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "custom_fields" ADD CONSTRAINT "custom_fields_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_change_requests" ADD CONSTRAINT "email_change_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_preferences" ADD CONSTRAINT "email_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_verifications" ADD CONSTRAINT "email_verifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_dates" ADD CONSTRAINT "event_dates_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_dates" ADD CONSTRAINT "event_dates_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_dates" ADD CONSTRAINT "event_dates_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_dates" ADD CONSTRAINT "event_dates_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_memberships" ADD CONSTRAINT "event_memberships_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_memberships" ADD CONSTRAINT "event_memberships_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_memberships" ADD CONSTRAINT "event_memberships_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_memberships" ADD CONSTRAINT "event_memberships_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_memberships" ADD CONSTRAINT "event_memberships_membership_fk" FOREIGN KEY ("workspace_membership_id") REFERENCES "public"."workspace_memberships"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_image_file_id_files_id_fk" FOREIGN KEY ("image_file_id") REFERENCES "public"."files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "files" ADD CONSTRAINT "files_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "files" ADD CONSTRAINT "files_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "files" ADD CONSTRAINT "files_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "files" ADD CONSTRAINT "files_uploaded_by_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guestlists" ADD CONSTRAINT "guestlists_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guestlists" ADD CONSTRAINT "guestlists_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guestlists" ADD CONSTRAINT "guestlists_briefing_template_id_templates_id_fk" FOREIGN KEY ("briefing_template_id") REFERENCES "public"."templates"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guestlists" ADD CONSTRAINT "guestlists_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guestlists" ADD CONSTRAINT "guestlists_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_date_limits" ADD CONSTRAINT "item_date_limits_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_date_limits" ADD CONSTRAINT "item_date_limits_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_date_limits" ADD CONSTRAINT "item_date_limits_event_date_id_event_dates_id_fk" FOREIGN KEY ("event_date_id") REFERENCES "public"."event_dates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_dates" ADD CONSTRAINT "item_dates_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_dates" ADD CONSTRAINT "item_dates_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_dates" ADD CONSTRAINT "item_dates_event_date_id_event_dates_id_fk" FOREIGN KEY ("event_date_id") REFERENCES "public"."event_dates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_guestlists" ADD CONSTRAINT "item_guestlists_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_guestlists" ADD CONSTRAINT "item_guestlists_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_guestlists" ADD CONSTRAINT "item_guestlists_guestlist_id_guestlists_id_fk" FOREIGN KEY ("guestlist_id") REFERENCES "public"."guestlists"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "oauth_states" ADD CONSTRAINT "oauth_states_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_contacts" ADD CONSTRAINT "partner_contacts_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_contacts" ADD CONSTRAINT "partner_contacts_partner_id_partners_id_fk" FOREIGN KEY ("partner_id") REFERENCES "public"."partners"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_contacts" ADD CONSTRAINT "partner_contacts_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_contacts" ADD CONSTRAINT "partner_contacts_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partners" ADD CONSTRAINT "partners_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partners" ADD CONSTRAINT "partners_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partners" ADD CONSTRAINT "partners_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "password_resets" ADD CONSTRAINT "password_resets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "related_attendees" ADD CONSTRAINT "related_attendees_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "related_attendees" ADD CONSTRAINT "related_attendees_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "related_attendees" ADD CONSTRAINT "related_attendees_attendee_id_attendees_id_fk" FOREIGN KEY ("attendee_id") REFERENCES "public"."attendees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "related_attendees" ADD CONSTRAINT "related_attendees_related_attendee_id_attendees_id_fk" FOREIGN KEY ("related_attendee_id") REFERENCES "public"."attendees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "related_attendees" ADD CONSTRAINT "related_attendees_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roles" ADD CONSTRAINT "roles_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "template_assignments" ADD CONSTRAINT "template_assignments_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "template_assignments" ADD CONSTRAINT "template_assignments_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "template_assignments" ADD CONSTRAINT "template_assignments_guestlist_id_guestlists_id_fk" FOREIGN KEY ("guestlist_id") REFERENCES "public"."guestlists"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "template_assignments" ADD CONSTRAINT "template_assignments_template_id_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."templates"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "template_assignments" ADD CONSTRAINT "template_assignments_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "template_assignments" ADD CONSTRAINT "template_assignments_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "templates" ADD CONSTRAINT "templates_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "templates" ADD CONSTRAINT "templates_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "templates" ADD CONSTRAINT "templates_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "templates" ADD CONSTRAINT "templates_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_avatar_file_id_files_id_fk" FOREIGN KEY ("avatar_file_id") REFERENCES "public"."files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_billing" ADD CONSTRAINT "workspace_billing_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_invitations" ADD CONSTRAINT "workspace_invitations_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_invitations" ADD CONSTRAINT "workspace_invitations_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_invitations" ADD CONSTRAINT "workspace_invitations_invited_by_users_id_fk" FOREIGN KEY ("invited_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_invitations" ADD CONSTRAINT "workspace_invitations_accepted_by_users_id_fk" FOREIGN KEY ("accepted_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_memberships" ADD CONSTRAINT "workspace_memberships_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_memberships" ADD CONSTRAINT "workspace_memberships_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_memberships" ADD CONSTRAINT "workspace_memberships_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_memberships" ADD CONSTRAINT "workspace_memberships_invited_by_users_id_fk" FOREIGN KEY ("invited_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspaces" ADD CONSTRAINT "workspaces_logo_file_id_files_id_fk" FOREIGN KEY ("logo_file_id") REFERENCES "public"."files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspaces" ADD CONSTRAINT "workspaces_deactivated_by_users_id_fk" FOREIGN KEY ("deactivated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activity_log_workspace_created_idx" ON "activity_log" USING btree ("workspace_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "activity_log_event_created_idx" ON "activity_log" USING btree ("event_id","created_at" DESC NULLS LAST) WHERE "activity_log"."event_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "activity_log_target_created_idx" ON "activity_log" USING btree ("target_type","target_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "assigned_items_attendee_deleted_idx" ON "assigned_items" USING btree ("attendee_id","deleted_at");--> statement-breakpoint
CREATE INDEX "assigned_items_item_deleted_idx" ON "assigned_items" USING btree ("item_id","deleted_at");--> statement-breakpoint
CREATE UNIQUE INDEX "attendee_custom_field_values_attendee_field_unique" ON "attendee_custom_field_values" USING btree ("attendee_id","custom_field_id");--> statement-breakpoint
CREATE INDEX "attendee_custom_field_values_field_idx" ON "attendee_custom_field_values" USING btree ("custom_field_id");--> statement-breakpoint
CREATE UNIQUE INDEX "attendee_dates_attendee_event_date_unique" ON "attendee_dates" USING btree ("attendee_id","event_date_id");--> statement-breakpoint
CREATE INDEX "attendee_dates_event_date_idx" ON "attendee_dates" USING btree ("event_date_id");--> statement-breakpoint
CREATE INDEX "attendee_remarks_attendee_deleted_idx" ON "attendee_remarks" USING btree ("attendee_id","deleted_at");--> statement-breakpoint
CREATE UNIQUE INDEX "attendees_event_display_number_unique" ON "attendees" USING btree ("event_id","display_number");--> statement-breakpoint
CREATE INDEX "attendees_event_listing_idx" ON "attendees" USING btree ("event_id","deleted_at","status","display_number","id");--> statement-breakpoint
CREATE INDEX "attendees_event_guestlist_listing_idx" ON "attendees" USING btree ("event_id","guestlist_id","deleted_at","status","display_number","id");--> statement-breakpoint
CREATE UNIQUE INDEX "attendees_access_key_unique" ON "attendees" USING btree ("access_key") WHERE "attendees"."deleted_at" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "auth_identities_provider_account_unique" ON "auth_identities" USING btree ("provider","provider_account_id");--> statement-breakpoint
CREATE UNIQUE INDEX "auth_identities_user_provider_unique" ON "auth_identities" USING btree ("user_id","provider");--> statement-breakpoint
CREATE UNIQUE INDEX "auth_sessions_refresh_token_hash_unique" ON "auth_sessions" USING btree ("refresh_token_hash");--> statement-breakpoint
CREATE INDEX "auth_sessions_user_id_idx" ON "auth_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "billing_action_outbox_drain_idx" ON "billing_action_outbox" USING btree ("next_retry_at") WHERE "billing_action_outbox"."status" IN ('pending', 'failed');--> statement-breakpoint
CREATE INDEX "billing_action_outbox_processing_idx" ON "billing_action_outbox" USING btree ("locked_at") WHERE "billing_action_outbox"."status" = 'processing';--> statement-breakpoint
CREATE UNIQUE INDEX "check_ins_active_attendee_date_unique" ON "check_ins" USING btree ("attendee_id","event_date_id") WHERE "check_ins"."undone_at" IS NULL AND "check_ins"."event_date_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "check_ins_active_attendee_nodate_unique" ON "check_ins" USING btree ("attendee_id") WHERE "check_ins"."undone_at" IS NULL AND "check_ins"."event_date_id" IS NULL;--> statement-breakpoint
CREATE INDEX "check_ins_workspace_event_date_idx" ON "check_ins" USING btree ("workspace_id","event_id","event_date_id");--> statement-breakpoint
CREATE INDEX "check_ins_attendee_idx" ON "check_ins" USING btree ("attendee_id");--> statement-breakpoint
CREATE INDEX "check_ins_event_checked_in_idx" ON "check_ins" USING btree ("event_id","checked_in_at");--> statement-breakpoint
CREATE UNIQUE INDEX "custom_fields_guestlist_key_unique" ON "custom_fields" USING btree ("guestlist_id","key");--> statement-breakpoint
CREATE INDEX "custom_fields_guestlist_status_idx" ON "custom_fields" USING btree ("guestlist_id","status");--> statement-breakpoint
CREATE INDEX "custom_fields_guestlist_sort_idx" ON "custom_fields" USING btree ("guestlist_id","sort_order");--> statement-breakpoint
CREATE INDEX "custom_fields_event_status_idx" ON "custom_fields" USING btree ("event_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "email_change_requests_token_hash_unique" ON "email_change_requests" USING btree ("token_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "email_change_requests_cancel_token_hash_unique" ON "email_change_requests" USING btree ("cancel_token_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "email_change_requests_user_active_unique" ON "email_change_requests" USING btree ("user_id") WHERE "email_change_requests"."consumed_at" IS NULL AND "email_change_requests"."cancelled_at" IS NULL AND "email_change_requests"."superseded_at" IS NULL;--> statement-breakpoint
CREATE INDEX "email_change_requests_user_id_idx" ON "email_change_requests" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "email_change_requests_new_email_idx" ON "email_change_requests" USING btree ("new_email");--> statement-breakpoint
CREATE INDEX "email_outbox_due_idx" ON "email_outbox" USING btree ("next_attempt_at") WHERE "email_outbox"."status" = 'queued';--> statement-breakpoint
CREATE INDEX "email_outbox_locked_idx" ON "email_outbox" USING btree ("locked_at") WHERE "email_outbox"."status" = 'processing';--> statement-breakpoint
CREATE UNIQUE INDEX "email_outbox_dedupe_unique" ON "email_outbox" USING btree ("dedupe_key") WHERE "email_outbox"."dedupe_key" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "email_outbox_body_purge_idx" ON "email_outbox" USING btree ("body_purge_at") WHERE "email_outbox"."body_purged_at" IS NULL;--> statement-breakpoint
CREATE INDEX "email_outbox_recipient_hash_idx" ON "email_outbox" USING btree ("recipient_hash","created_at");--> statement-breakpoint
CREATE INDEX "email_outbox_template_idx" ON "email_outbox" USING btree ("template_key","created_at");--> statement-breakpoint
CREATE INDEX "email_outbox_status_created_idx" ON "email_outbox" USING btree ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "email_verifications_token_hash_unique" ON "email_verifications" USING btree ("token_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "email_verifications_user_active_unique" ON "email_verifications" USING btree ("user_id") WHERE "email_verifications"."consumed_at" IS NULL AND "email_verifications"."superseded_at" IS NULL;--> statement-breakpoint
CREATE INDEX "email_verifications_user_id_idx" ON "email_verifications" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "event_dates_event_starts_name_idx" ON "event_dates" USING btree ("event_id","starts_at","name");--> statement-breakpoint
CREATE INDEX "event_dates_workspace_event_idx" ON "event_dates" USING btree ("workspace_id","event_id");--> statement-breakpoint
CREATE UNIQUE INDEX "event_memberships_membership_event_role_unique" ON "event_memberships" USING btree ("workspace_membership_id","event_id","role_id");--> statement-breakpoint
CREATE INDEX "event_memberships_workspace_event_idx" ON "event_memberships" USING btree ("workspace_id","event_id");--> statement-breakpoint
CREATE INDEX "event_memberships_workspace_membership_idx" ON "event_memberships" USING btree ("workspace_membership_id");--> statement-breakpoint
CREATE INDEX "event_memberships_role_idx" ON "event_memberships" USING btree ("role_id");--> statement-breakpoint
CREATE INDEX "events_workspace_status_deleted_idx" ON "events" USING btree ("workspace_id","status","deleted_at");--> statement-breakpoint
CREATE INDEX "events_workspace_deleted_idx" ON "events" USING btree ("workspace_id","deleted_at");--> statement-breakpoint
CREATE UNIQUE INDEX "events_workspace_slug_unique" ON "events" USING btree ("workspace_id","slug");--> statement-breakpoint
CREATE UNIQUE INDEX "files_storage_identity_unique" ON "files" USING btree ("storage_provider","bucket","storage_key");--> statement-breakpoint
CREATE INDEX "files_workspace_kind_idx" ON "files" USING btree ("workspace_id","kind") WHERE "files"."workspace_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "files_event_kind_idx" ON "files" USING btree ("event_id","kind") WHERE "files"."event_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "files_user_kind_idx" ON "files" USING btree ("user_id","kind") WHERE "files"."user_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "files_uploaded_by_idx" ON "files" USING btree ("uploaded_by");--> statement-breakpoint
CREATE INDEX "files_pending_expiry_idx" ON "files" USING btree ("status","upload_expires_at") WHERE "files"."status" = 'pending';--> statement-breakpoint
CREATE INDEX "files_storage_cleanup_idx" ON "files" USING btree ("deleted_at","storage_deleted_at") WHERE "files"."deleted_at" IS NOT NULL AND "files"."storage_deleted_at" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "guestlists_event_slug_unique" ON "guestlists" USING btree ("event_id","slug");--> statement-breakpoint
CREATE UNIQUE INDEX "guestlists_event_code_prefix_unique" ON "guestlists" USING btree ("event_id","code_prefix");--> statement-breakpoint
CREATE UNIQUE INDEX "guestlists_event_name_ci_unique" ON "guestlists" USING btree ("event_id",lower("name"));--> statement-breakpoint
CREATE INDEX "guestlists_event_status_deleted_idx" ON "guestlists" USING btree ("event_id","status","deleted_at");--> statement-breakpoint
CREATE INDEX "guestlists_event_sort_idx" ON "guestlists" USING btree ("event_id","sort_order");--> statement-breakpoint
CREATE UNIQUE INDEX "item_date_limits_item_event_date_unique" ON "item_date_limits" USING btree ("item_id","event_date_id");--> statement-breakpoint
CREATE INDEX "item_date_limits_event_date_idx" ON "item_date_limits" USING btree ("event_date_id");--> statement-breakpoint
CREATE UNIQUE INDEX "item_dates_item_event_date_unique" ON "item_dates" USING btree ("item_id","event_date_id");--> statement-breakpoint
CREATE INDEX "item_dates_event_date_idx" ON "item_dates" USING btree ("event_date_id");--> statement-breakpoint
CREATE UNIQUE INDEX "item_guestlists_item_guestlist_unique" ON "item_guestlists" USING btree ("item_id","guestlist_id");--> statement-breakpoint
CREATE INDEX "item_guestlists_guestlist_idx" ON "item_guestlists" USING btree ("guestlist_id");--> statement-breakpoint
CREATE UNIQUE INDEX "items_event_name_ci_unique" ON "items" USING btree ("event_id",lower("name"));--> statement-breakpoint
CREATE INDEX "items_event_status_deleted_idx" ON "items" USING btree ("event_id","status","deleted_at");--> statement-breakpoint
CREATE INDEX "items_event_sort_idx" ON "items" USING btree ("event_id","sort_order");--> statement-breakpoint
CREATE UNIQUE INDEX "oauth_states_provider_state_hash_unique" ON "oauth_states" USING btree ("provider","state_hash");--> statement-breakpoint
CREATE INDEX "oauth_states_unconsumed_expiry_idx" ON "oauth_states" USING btree ("expires_at") WHERE "oauth_states"."consumed_at" IS NULL;--> statement-breakpoint
CREATE INDEX "oauth_states_user_id_idx" ON "oauth_states" USING btree ("user_id") WHERE "oauth_states"."user_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "partner_contacts_partner_status_deleted_idx" ON "partner_contacts" USING btree ("partner_id","status","deleted_at");--> statement-breakpoint
CREATE UNIQUE INDEX "partner_contacts_one_primary_unique" ON "partner_contacts" USING btree ("partner_id") WHERE "partner_contacts"."is_primary" AND "partner_contacts"."deleted_at" IS NULL AND "partner_contacts"."status" = 'active';--> statement-breakpoint
CREATE UNIQUE INDEX "partners_workspace_name_ci_unique" ON "partners" USING btree ("workspace_id",lower("name"));--> statement-breakpoint
CREATE INDEX "partners_workspace_status_deleted_idx" ON "partners" USING btree ("workspace_id","status","deleted_at");--> statement-breakpoint
CREATE UNIQUE INDEX "password_resets_token_hash_unique" ON "password_resets" USING btree ("token_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "password_resets_user_active_unique" ON "password_resets" USING btree ("user_id") WHERE "password_resets"."consumed_at" IS NULL AND "password_resets"."superseded_at" IS NULL;--> statement-breakpoint
CREATE INDEX "password_resets_user_id_idx" ON "password_resets" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "related_attendees_pair_unique" ON "related_attendees" USING btree ("attendee_id","related_attendee_id");--> statement-breakpoint
CREATE UNIQUE INDEX "roles_system_scope_key_unique" ON "roles" USING btree ("scope","key") WHERE "roles"."is_system" = true;--> statement-breakpoint
CREATE UNIQUE INDEX "roles_custom_workspace_scope_name_unique" ON "roles" USING btree ("workspace_id","scope",lower("name")) WHERE "roles"."is_system" = false AND "roles"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "roles_workspace_scope_idx" ON "roles" USING btree ("workspace_id","scope");--> statement-breakpoint
CREATE INDEX "roles_scope_is_system_idx" ON "roles" USING btree ("scope","is_system");--> statement-breakpoint
CREATE UNIQUE INDEX "stripe_events_event_id_unique" ON "stripe_events" USING btree ("stripe_event_id");--> statement-breakpoint
CREATE INDEX "stripe_events_status_received_idx" ON "stripe_events" USING btree ("processing_status","received_at");--> statement-breakpoint
CREATE UNIQUE INDEX "template_assignments_event_default_unique" ON "template_assignments" USING btree ("event_id","template_type") WHERE "template_assignments"."guestlist_id" IS NULL AND "template_assignments"."segment_id" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "template_assignments_guestlist_unique" ON "template_assignments" USING btree ("event_id","template_type","guestlist_id") WHERE "template_assignments"."guestlist_id" IS NOT NULL AND "template_assignments"."segment_id" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "template_assignments_guestlist_segment_unique" ON "template_assignments" USING btree ("event_id","template_type","guestlist_id","segment_id") WHERE "template_assignments"."segment_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "template_assignments_lookup_idx" ON "template_assignments" USING btree ("event_id","template_type","guestlist_id","segment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "templates_event_type_name_ci_unique" ON "templates" USING btree ("event_id","type",lower("name"));--> statement-breakpoint
CREATE INDEX "templates_event_type_status_deleted_idx" ON "templates" USING btree ("event_id","type","status","deleted_at");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_unique" ON "users" USING btree ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "workspace_billing_stripe_customer_unique" ON "workspace_billing" USING btree ("stripe_customer_id") WHERE "workspace_billing"."stripe_customer_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "workspace_billing_stripe_subscription_unique" ON "workspace_billing" USING btree ("stripe_subscription_id") WHERE "workspace_billing"."stripe_subscription_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "workspace_billing_stripe_schedule_unique" ON "workspace_billing" USING btree ("stripe_subscription_schedule_id") WHERE "workspace_billing"."stripe_subscription_schedule_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "workspace_invitations_token_hash_unique" ON "workspace_invitations" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "workspace_invitations_workspace_email_idx" ON "workspace_invitations" USING btree ("workspace_id","email");--> statement-breakpoint
CREATE INDEX "workspace_invitations_role_idx" ON "workspace_invitations" USING btree ("role_id");--> statement-breakpoint
CREATE UNIQUE INDEX "workspace_memberships_active_user_unique" ON "workspace_memberships" USING btree ("workspace_id","user_id") WHERE "workspace_memberships"."status" <> 'removed';--> statement-breakpoint
CREATE INDEX "workspace_memberships_workspace_status_idx" ON "workspace_memberships" USING btree ("workspace_id","status");--> statement-breakpoint
CREATE INDEX "workspace_memberships_user_idx" ON "workspace_memberships" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "workspace_memberships_role_idx" ON "workspace_memberships" USING btree ("role_id");--> statement-breakpoint
CREATE UNIQUE INDEX "workspaces_slug_unique" ON "workspaces" USING btree ("slug");