CREATE TYPE "public"."issue_source" AS ENUM('check_in', 'internal', 'portal_download', 'briefing_page_download');--> statement-breakpoint
CREATE TYPE "public"."issued_by_actor_type" AS ENUM('user', 'system', 'partner_contact');--> statement-breakpoint
CREATE TABLE "check_ins" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"event_date_id" uuid,
	"attendee_id" uuid NOT NULL,
	"checked_in_at" timestamp with time zone DEFAULT now() NOT NULL,
	"checked_in_by_actor_type" "issued_by_actor_type",
	"checked_in_by_actor_id" uuid,
	"undone_at" timestamp with time zone,
	"undone_by_actor_type" "issued_by_actor_type",
	"undone_by_actor_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "assigned_items" ADD COLUMN "issued_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "assigned_items" ADD COLUMN "issued_by_actor_type" "issued_by_actor_type";--> statement-breakpoint
ALTER TABLE "assigned_items" ADD COLUMN "issued_by_actor_id" uuid;--> statement-breakpoint
ALTER TABLE "assigned_items" ADD COLUMN "issue_source" "issue_source";--> statement-breakpoint
ALTER TABLE "check_ins" ADD CONSTRAINT "check_ins_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "check_ins" ADD CONSTRAINT "check_ins_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "check_ins" ADD CONSTRAINT "check_ins_event_date_id_event_dates_id_fk" FOREIGN KEY ("event_date_id") REFERENCES "public"."event_dates"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "check_ins" ADD CONSTRAINT "check_ins_attendee_id_attendees_id_fk" FOREIGN KEY ("attendee_id") REFERENCES "public"."attendees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "check_ins_active_attendee_unique" ON "check_ins" USING btree ("attendee_id") WHERE "check_ins"."undone_at" IS NULL;--> statement-breakpoint
CREATE INDEX "check_ins_workspace_event_date_idx" ON "check_ins" USING btree ("workspace_id","event_id","event_date_id");--> statement-breakpoint
CREATE INDEX "check_ins_attendee_idx" ON "check_ins" USING btree ("attendee_id");--> statement-breakpoint
CREATE INDEX "check_ins_event_checked_in_idx" ON "check_ins" USING btree ("event_id","checked_in_at");