CREATE TYPE "public"."template_status" AS ENUM('active', 'archived');--> statement-breakpoint
CREATE TYPE "public"."template_type" AS ENUM('briefing_page', 'order_page', 'attendee_email', 'order_email');--> statement-breakpoint
ALTER TYPE "public"."file_kind" ADD VALUE 'template_media';--> statement-breakpoint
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
ALTER TABLE "files" DROP CONSTRAINT "files_kind_scope_check";--> statement-breakpoint
ALTER TABLE "templates" ADD CONSTRAINT "templates_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "templates" ADD CONSTRAINT "templates_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "templates" ADD CONSTRAINT "templates_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "templates" ADD CONSTRAINT "templates_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "templates_event_type_name_ci_unique" ON "templates" USING btree ("event_id","type",lower("name"));--> statement-breakpoint
CREATE INDEX "templates_event_type_status_deleted_idx" ON "templates" USING btree ("event_id","type","status","deleted_at");--> statement-breakpoint
ALTER TABLE "guestlists" ADD CONSTRAINT "guestlists_briefing_template_id_templates_id_fk" FOREIGN KEY ("briefing_template_id") REFERENCES "public"."templates"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "files" ADD CONSTRAINT "files_kind_scope_check" CHECK ((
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
        "files"."kind" = 'template_media'
        AND "files"."workspace_id" IS NOT NULL
        AND "files"."event_id" IS NOT NULL
        AND "files"."user_id" IS NULL
      ));