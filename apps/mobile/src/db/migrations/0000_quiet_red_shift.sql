CREATE TABLE `account_cache` (
	`user_id` text PRIMARY KEY NOT NULL,
	`user_json` text NOT NULL,
	`memberships_json` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `app_meta` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text
);
--> statement-breakpoint
CREATE TABLE `assigned_items` (
	`id` text PRIMARY KEY NOT NULL,
	`attendee_id` text NOT NULL,
	`workspace_id` text NOT NULL,
	`event_id` text NOT NULL,
	`item_id` text NOT NULL,
	`item_name` text NOT NULL,
	`item_category` text NOT NULL,
	`event_date_id` text,
	`status` text NOT NULL,
	`issued_at` text
);
--> statement-breakpoint
CREATE INDEX `assigned_items_attendee_idx` ON `assigned_items` (`attendee_id`);--> statement-breakpoint
CREATE TABLE `attendee_custom_field_values` (
	`attendee_id` text NOT NULL,
	`custom_field_id` text NOT NULL,
	`workspace_id` text NOT NULL,
	`event_id` text NOT NULL,
	`value_json` text,
	PRIMARY KEY(`attendee_id`, `custom_field_id`)
);
--> statement-breakpoint
CREATE TABLE `attendees` (
	`id` text PRIMARY KEY NOT NULL,
	`server_id` text,
	`account_id` text NOT NULL,
	`workspace_id` text NOT NULL,
	`event_id` text NOT NULL,
	`guestlist_id` text NOT NULL,
	`display_number` integer,
	`display_id` text,
	`name` text NOT NULL,
	`email` text,
	`status` text NOT NULL,
	`source` text DEFAULT 'INTERNAL' NOT NULL,
	`event_date_ids_json` text DEFAULT '[]' NOT NULL,
	`search_text` text NOT NULL,
	`sync_status` text DEFAULT 'synced' NOT NULL,
	`deleted_remotely` integer DEFAULT 0 NOT NULL,
	`sync_generation` integer DEFAULT 0 NOT NULL,
	`server_version` integer,
	`server_updated_at` text,
	`server_created_at` text,
	`local_updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `attendees_server_id_unique` ON `attendees` (`server_id`);--> statement-breakpoint
CREATE INDEX `attendees_event_status_idx` ON `attendees` (`event_id`,`status`,`display_number`);--> statement-breakpoint
CREATE INDEX `attendees_event_guestlist_idx` ON `attendees` (`event_id`,`guestlist_id`);--> statement-breakpoint
CREATE INDEX `attendees_event_sync_idx` ON `attendees` (`event_id`,`sync_status`);--> statement-breakpoint
CREATE INDEX `attendees_workspace_idx` ON `attendees` (`workspace_id`);--> statement-breakpoint
CREATE TABLE `check_ins` (
	`id` text PRIMARY KEY NOT NULL,
	`attendee_id` text NOT NULL,
	`workspace_id` text NOT NULL,
	`event_id` text NOT NULL,
	`event_date_id` text DEFAULT '' NOT NULL,
	`checked_in_at` text NOT NULL,
	`checked_in_by_name` text,
	`pending` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `check_ins_attendee_date_unique` ON `check_ins` (`attendee_id`,`event_date_id`);--> statement-breakpoint
CREATE INDEX `check_ins_event_idx` ON `check_ins` (`event_id`);--> statement-breakpoint
CREATE TABLE `event_dates` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`event_id` text NOT NULL,
	`starts_at` text NOT NULL,
	`ends_at` text NOT NULL,
	`name` text,
	`is_show_day` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `event_dates_event_idx` ON `event_dates` (`event_id`,`starts_at`);--> statement-breakpoint
CREATE TABLE `events` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`workspace_id` text NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`timezone` text NOT NULL,
	`status` text NOT NULL,
	`schedule_state` text,
	`first_starts_at` text,
	`permissions_json` text DEFAULT '[]' NOT NULL,
	`server_updated_at` text,
	`synced_at` text
);
--> statement-breakpoint
CREATE INDEX `events_workspace_idx` ON `events` (`workspace_id`,`schedule_state`,`first_starts_at`);--> statement-breakpoint
CREATE TABLE `guestlists` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`event_id` text NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`code_prefix` text NOT NULL,
	`color` text,
	`status` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`custom_fields_json` text DEFAULT '[]' NOT NULL,
	`server_updated_at` text
);
--> statement-breakpoint
CREATE INDEX `guestlists_event_idx` ON `guestlists` (`event_id`,`sort_order`);--> statement-breakpoint
CREATE TABLE `outbox_operations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`type` text NOT NULL,
	`account_id` text NOT NULL,
	`workspace_id` text NOT NULL,
	`event_id` text NOT NULL,
	`entity_local_id` text NOT NULL,
	`entity_server_id` text,
	`payload_json` text NOT NULL,
	`baseline_json` text,
	`idempotency_key` text NOT NULL,
	`operation_key` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`attempt_count` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`last_attempt_at` text,
	`next_attempt_at` text,
	`last_error_category` text,
	`last_error_message` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `outbox_active_key_unique` ON `outbox_operations` (`operation_key`) WHERE status IN ('pending', 'inflight');--> statement-breakpoint
CREATE INDEX `outbox_dispatch_idx` ON `outbox_operations` (`status`,`next_attempt_at`);--> statement-breakpoint
CREATE INDEX `outbox_entity_idx` ON `outbox_operations` (`entity_local_id`);--> statement-breakpoint
CREATE TABLE `sync_conflicts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`account_id` text NOT NULL,
	`workspace_id` text NOT NULL,
	`event_id` text NOT NULL,
	`entity_type` text DEFAULT 'attendee' NOT NULL,
	`entity_local_id` text NOT NULL,
	`fields_json` text NOT NULL,
	`server_snapshot_json` text NOT NULL,
	`local_snapshot_json` text NOT NULL,
	`outbox_operation_ids_json` text NOT NULL,
	`created_at` text NOT NULL,
	`resolved_at` text,
	`resolution` text
);
--> statement-breakpoint
CREATE INDEX `sync_conflicts_entity_idx` ON `sync_conflicts` (`entity_local_id`,`resolved_at`);--> statement-breakpoint
CREATE TABLE `workspace_cache` (
	`workspace_id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`permissions_json` text DEFAULT '[]' NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `workspace_sync_state` (
	`workspace_id` text NOT NULL,
	`event_id` text DEFAULT '' NOT NULL,
	`last_sync_at` text,
	`changes_cursor` text,
	`sync_generation` integer DEFAULT 0 NOT NULL,
	`last_sync_error_json` text,
	`selected_event_id` text,
	PRIMARY KEY(`workspace_id`, `event_id`)
);
