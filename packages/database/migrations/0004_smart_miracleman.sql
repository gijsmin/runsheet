ALTER TABLE "assigned_items" ALTER COLUMN "attendee_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "assigned_items" ADD COLUMN "order_id" uuid;--> statement-breakpoint
ALTER TABLE "assigned_items" ADD COLUMN "scope" "item_request_scope" DEFAULT 'attendee' NOT NULL;--> statement-breakpoint
ALTER TABLE "assigned_items" ADD COLUMN "review_note" text;--> statement-breakpoint
ALTER TABLE "attendees" ADD COLUMN "order_id" uuid;--> statement-breakpoint
ALTER TABLE "attendees" ADD COLUMN "review_note" text;--> statement-breakpoint
ALTER TABLE "assigned_items" ADD CONSTRAINT "assigned_items_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendees" ADD CONSTRAINT "attendees_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "assigned_items_order_deleted_idx" ON "assigned_items" USING btree ("order_id","deleted_at");--> statement-breakpoint
CREATE INDEX "attendees_order_deleted_idx" ON "attendees" USING btree ("order_id","deleted_at");--> statement-breakpoint
ALTER TABLE "assigned_items" ADD CONSTRAINT "assigned_items_scope_shape_check" CHECK (("assigned_items"."scope" = 'attendee' AND "assigned_items"."attendee_id" IS NOT NULL) OR ("assigned_items"."scope" = 'order' AND "assigned_items"."attendee_id" IS NULL AND "assigned_items"."order_id" IS NOT NULL));