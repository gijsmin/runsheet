CREATE TABLE `items` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`event_id` text NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`color` text,
	`icon` text,
	`applies_to_mode` text NOT NULL,
	`assignment_scope` text NOT NULL,
	`status` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`dates_json` text DEFAULT '[]' NOT NULL,
	`guestlists_json` text DEFAULT '[]' NOT NULL,
	`server_updated_at` text
);
--> statement-breakpoint
CREATE INDEX `items_event_sort_idx` ON `items` (`event_id`,`sort_order`);--> statement-breakpoint
ALTER TABLE `assigned_items` ADD `server_id` text;--> statement-breakpoint
ALTER TABLE `assigned_items` ADD `item_color` text;--> statement-breakpoint
ALTER TABLE `assigned_items` ADD `created_at` text NOT NULL;--> statement-breakpoint
ALTER TABLE `assigned_items` ADD `pending_op` text;--> statement-breakpoint
ALTER TABLE `assigned_items` ADD `deleted_locally` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `assigned_items_server_id_unique` ON `assigned_items` (`server_id`);