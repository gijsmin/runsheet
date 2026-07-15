CREATE TABLE `attendee_relations` (
	`attendee_id` text NOT NULL,
	`related_attendee_server_id` text NOT NULL,
	`relation_type` text,
	`workspace_id` text NOT NULL,
	`event_id` text NOT NULL,
	PRIMARY KEY(`attendee_id`, `related_attendee_server_id`),
	FOREIGN KEY (`attendee_id`) REFERENCES `attendees`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `attendee_remarks` (
	`id` text PRIMARY KEY NOT NULL,
	`attendee_id` text NOT NULL,
	`workspace_id` text NOT NULL,
	`event_id` text NOT NULL,
	`body` text NOT NULL,
	`created_by_name` text,
	`created_by_title` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`pending_op` text,
	FOREIGN KEY (`attendee_id`) REFERENCES `attendees`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `attendee_remarks_attendee_idx` ON `attendee_remarks` (`attendee_id`);