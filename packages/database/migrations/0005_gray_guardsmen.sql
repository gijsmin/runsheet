CREATE TABLE "attendee_dates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"attendee_id" uuid NOT NULL,
	"event_date_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "attendee_dates" ADD CONSTRAINT "attendee_dates_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendee_dates" ADD CONSTRAINT "attendee_dates_attendee_id_attendees_id_fk" FOREIGN KEY ("attendee_id") REFERENCES "public"."attendees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendee_dates" ADD CONSTRAINT "attendee_dates_event_date_id_event_dates_id_fk" FOREIGN KEY ("event_date_id") REFERENCES "public"."event_dates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "attendee_dates_attendee_event_date_unique" ON "attendee_dates" USING btree ("attendee_id","event_date_id");--> statement-breakpoint
CREATE INDEX "attendee_dates_event_date_idx" ON "attendee_dates" USING btree ("event_date_id");