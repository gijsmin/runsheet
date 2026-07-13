PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_outbox_operations` (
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
	`last_error_message` text,
	FOREIGN KEY (`entity_local_id`) REFERENCES `attendees`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_outbox_operations`("id", "type", "account_id", "workspace_id", "event_id", "entity_local_id", "entity_server_id", "payload_json", "baseline_json", "idempotency_key", "operation_key", "status", "attempt_count", "created_at", "last_attempt_at", "next_attempt_at", "last_error_category", "last_error_message") SELECT "id", "type", "account_id", "workspace_id", "event_id", "entity_local_id", "entity_server_id", "payload_json", "baseline_json", "idempotency_key", "operation_key", "status", "attempt_count", "created_at", "last_attempt_at", "next_attempt_at", "last_error_category", "last_error_message" FROM `outbox_operations`;--> statement-breakpoint
DROP TABLE `outbox_operations`;--> statement-breakpoint
ALTER TABLE `__new_outbox_operations` RENAME TO `outbox_operations`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `outbox_active_key_unique` ON `outbox_operations` (`operation_key`) WHERE status IN ('pending', 'inflight');--> statement-breakpoint
CREATE INDEX `outbox_dispatch_idx` ON `outbox_operations` (`account_id`,`workspace_id`,`event_id`,`status`,`next_attempt_at`,`id`);--> statement-breakpoint
CREATE INDEX `outbox_entity_idx` ON `outbox_operations` (`entity_local_id`);--> statement-breakpoint
ALTER TABLE `workspace_sync_state` ADD `full_snapshot_generation` integer;--> statement-breakpoint
CREATE INDEX `attendees_scope_order_idx` ON `attendees` (`workspace_id`,`event_id`,`deleted_remotely`,`name`,`id`);--> statement-breakpoint
CREATE TABLE `__new_assigned_items` (
	`id` text PRIMARY KEY NOT NULL,
	`attendee_id` text NOT NULL,
	`workspace_id` text NOT NULL,
	`event_id` text NOT NULL,
	`item_id` text NOT NULL,
	`item_name` text NOT NULL,
	`item_category` text NOT NULL,
	`event_date_id` text,
	`status` text NOT NULL,
	`issued_at` text,
	FOREIGN KEY (`attendee_id`) REFERENCES `attendees`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_assigned_items`("id", "attendee_id", "workspace_id", "event_id", "item_id", "item_name", "item_category", "event_date_id", "status", "issued_at") SELECT "id", "attendee_id", "workspace_id", "event_id", "item_id", "item_name", "item_category", "event_date_id", "status", "issued_at" FROM `assigned_items`;--> statement-breakpoint
DROP TABLE `assigned_items`;--> statement-breakpoint
ALTER TABLE `__new_assigned_items` RENAME TO `assigned_items`;--> statement-breakpoint
CREATE INDEX `assigned_items_attendee_idx` ON `assigned_items` (`attendee_id`);--> statement-breakpoint
CREATE TABLE `__new_attendee_custom_field_values` (
	`attendee_id` text NOT NULL,
	`custom_field_id` text NOT NULL,
	`workspace_id` text NOT NULL,
	`event_id` text NOT NULL,
	`value_json` text,
	PRIMARY KEY(`attendee_id`, `custom_field_id`),
	FOREIGN KEY (`attendee_id`) REFERENCES `attendees`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_attendee_custom_field_values`("attendee_id", "custom_field_id", "workspace_id", "event_id", "value_json") SELECT "attendee_id", "custom_field_id", "workspace_id", "event_id", "value_json" FROM `attendee_custom_field_values`;--> statement-breakpoint
DROP TABLE `attendee_custom_field_values`;--> statement-breakpoint
ALTER TABLE `__new_attendee_custom_field_values` RENAME TO `attendee_custom_field_values`;--> statement-breakpoint
CREATE TABLE `__new_check_ins` (
	`id` text PRIMARY KEY NOT NULL,
	`attendee_id` text NOT NULL,
	`workspace_id` text NOT NULL,
	`event_id` text NOT NULL,
	`event_date_id` text DEFAULT '' NOT NULL,
	`checked_in_at` text NOT NULL,
	`checked_in_by_name` text,
	`pending` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`attendee_id`) REFERENCES `attendees`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_check_ins`("id", "attendee_id", "workspace_id", "event_id", "event_date_id", "checked_in_at", "checked_in_by_name", "pending") SELECT "id", "attendee_id", "workspace_id", "event_id", "event_date_id", "checked_in_at", "checked_in_by_name", "pending" FROM `check_ins`;--> statement-breakpoint
DROP TABLE `check_ins`;--> statement-breakpoint
ALTER TABLE `__new_check_ins` RENAME TO `check_ins`;--> statement-breakpoint
CREATE UNIQUE INDEX `check_ins_attendee_date_unique` ON `check_ins` (`attendee_id`,`event_date_id`);--> statement-breakpoint
CREATE INDEX `check_ins_event_idx` ON `check_ins` (`event_id`);--> statement-breakpoint
CREATE TABLE `__new_sync_conflicts` (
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
	`resolution` text,
	FOREIGN KEY (`entity_local_id`) REFERENCES `attendees`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_sync_conflicts`("id", "account_id", "workspace_id", "event_id", "entity_type", "entity_local_id", "fields_json", "server_snapshot_json", "local_snapshot_json", "outbox_operation_ids_json", "created_at", "resolved_at", "resolution") SELECT "id", "account_id", "workspace_id", "event_id", "entity_type", "entity_local_id", "fields_json", "server_snapshot_json", "local_snapshot_json", "outbox_operation_ids_json", "created_at", "resolved_at", "resolution" FROM `sync_conflicts`;--> statement-breakpoint
DROP TABLE `sync_conflicts`;--> statement-breakpoint
ALTER TABLE `__new_sync_conflicts` RENAME TO `sync_conflicts`;--> statement-breakpoint
CREATE INDEX `sync_conflicts_entity_idx` ON `sync_conflicts` (`entity_local_id`,`resolved_at`);