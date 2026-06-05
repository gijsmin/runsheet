-- Non-destructive rename of the attendee notes feature to "remarks".
-- Renames the table, its index, primary key, and foreign keys in place, then
-- migrates the dependent permission keys and activity-type strings. No data is
-- dropped or recreated.
ALTER TABLE "attendee_notes" RENAME TO "attendee_remarks";--> statement-breakpoint
ALTER INDEX "attendee_notes_attendee_deleted_idx" RENAME TO "attendee_remarks_attendee_deleted_idx";--> statement-breakpoint
ALTER INDEX "attendee_notes_pkey" RENAME TO "attendee_remarks_pkey";--> statement-breakpoint
ALTER TABLE "attendee_remarks" RENAME CONSTRAINT "attendee_notes_workspace_id_workspaces_id_fk" TO "attendee_remarks_workspace_id_workspaces_id_fk";--> statement-breakpoint
ALTER TABLE "attendee_remarks" RENAME CONSTRAINT "attendee_notes_event_id_events_id_fk" TO "attendee_remarks_event_id_events_id_fk";--> statement-breakpoint
ALTER TABLE "attendee_remarks" RENAME CONSTRAINT "attendee_notes_attendee_id_attendees_id_fk" TO "attendee_remarks_attendee_id_attendees_id_fk";--> statement-breakpoint
ALTER TABLE "attendee_remarks" RENAME CONSTRAINT "attendee_notes_created_by_user_id_users_id_fk" TO "attendee_remarks_created_by_user_id_users_id_fk";--> statement-breakpoint
ALTER TABLE "attendee_remarks" RENAME CONSTRAINT "attendee_notes_updated_by_user_id_users_id_fk" TO "attendee_remarks_updated_by_user_id_users_id_fk";--> statement-breakpoint
UPDATE "roles" SET "permissions" = (
  SELECT jsonb_agg(
    CASE
      WHEN elem = '"attendee.notes.view"'::jsonb THEN '"attendee.remarks.view"'::jsonb
      WHEN elem = '"attendee.notes.manage"'::jsonb THEN '"attendee.remarks.manage"'::jsonb
      ELSE elem
    END
  )
  FROM jsonb_array_elements("permissions") AS elem
)
WHERE "permissions" @> '["attendee.notes.view"]'::jsonb
   OR "permissions" @> '["attendee.notes.manage"]'::jsonb;--> statement-breakpoint
UPDATE "activity_log" SET "type" = 'attendee.remark_added' WHERE "type" = 'attendee.note_added';--> statement-breakpoint
UPDATE "activity_log" SET "type" = 'attendee.remark_updated' WHERE "type" = 'attendee.note_updated';
