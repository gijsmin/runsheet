PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_assigned_items` (
	`id` text PRIMARY KEY NOT NULL,
	`attendee_id` text NOT NULL,
	`workspace_id` text NOT NULL,
	`event_id` text NOT NULL,
	`item_id` text NOT NULL,
	`item_name` text NOT NULL,
	`item_category` text NOT NULL,
	`item_color` text,
	`event_date_id` text,
	`status` text NOT NULL,
	`issued_at` text,
	`created_at` text DEFAULT '' NOT NULL,
	`pending_op` text,
	`deleted_locally` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`attendee_id`) REFERENCES `attendees`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_assigned_items`("id", "attendee_id", "workspace_id", "event_id", "item_id", "item_name", "item_category", "item_color", "event_date_id", "status", "issued_at", "created_at", "pending_op", "deleted_locally") SELECT "id", "attendee_id", "workspace_id", "event_id", "item_id", "item_name", "item_category", "item_color", "event_date_id", "status", "issued_at", "created_at", "pending_op", "deleted_locally" FROM `assigned_items`;--> statement-breakpoint
DROP TABLE `assigned_items`;--> statement-breakpoint
ALTER TABLE `__new_assigned_items` RENAME TO `assigned_items`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `assigned_items_attendee_idx` ON `assigned_items` (`attendee_id`);