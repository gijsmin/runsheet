ALTER TABLE `items` ADD `quantity_limit_mode` text DEFAULT 'UNLIMITED' NOT NULL;--> statement-breakpoint
ALTER TABLE `items` ADD `quantity_limit` integer;--> statement-breakpoint
ALTER TABLE `items` ADD `date_limits_json` text DEFAULT '[]' NOT NULL;