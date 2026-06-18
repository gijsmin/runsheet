DROP TABLE "domain_events" CASCADE;--> statement-breakpoint
ALTER TABLE "email_change_requests" RENAME COLUMN "requested_ip" TO "ip_address";--> statement-breakpoint
ALTER TABLE "email_change_requests" RENAME COLUMN "requested_user_agent" TO "user_agent";--> statement-breakpoint
ALTER TABLE "email_verifications" RENAME COLUMN "email_at_request_time" TO "email";--> statement-breakpoint
ALTER TABLE "email_verifications" RENAME COLUMN "requested_ip" TO "ip_address";--> statement-breakpoint
ALTER TABLE "email_verifications" RENAME COLUMN "requested_user_agent" TO "user_agent";--> statement-breakpoint
ALTER TABLE "password_resets" RENAME COLUMN "requested_ip" TO "ip_address";