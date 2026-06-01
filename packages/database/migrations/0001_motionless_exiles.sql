CREATE TYPE "public"."partner_contact_status" AS ENUM('active', 'archived');--> statement-breakpoint
CREATE TYPE "public"."partner_status" AS ENUM('active', 'archived');--> statement-breakpoint
CREATE TYPE "public"."partner_type" AS ENUM('artist', 'agency', 'crew_company', 'supplier', 'sponsor', 'press', 'security', 'hospitality', 'volunteer_organization', 'other');--> statement-breakpoint
CREATE TABLE "partner_contacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"partner_id" uuid NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text,
	"email" text,
	"phone" text,
	"role" text,
	"notes" text,
	"is_primary" boolean DEFAULT false NOT NULL,
	"status" "partner_contact_status" DEFAULT 'active' NOT NULL,
	"created_by_user_id" uuid,
	"updated_by_user_id" uuid,
	"archived_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "partners" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"name" text NOT NULL,
	"type" "partner_type" NOT NULL,
	"status" "partner_status" DEFAULT 'active' NOT NULL,
	"website" text,
	"email_domain" text,
	"phone" text,
	"notes" text,
	"created_by_user_id" uuid,
	"updated_by_user_id" uuid,
	"archived_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "partner_contacts" ADD CONSTRAINT "partner_contacts_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_contacts" ADD CONSTRAINT "partner_contacts_partner_id_partners_id_fk" FOREIGN KEY ("partner_id") REFERENCES "public"."partners"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_contacts" ADD CONSTRAINT "partner_contacts_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_contacts" ADD CONSTRAINT "partner_contacts_updated_by_user_id_users_id_fk" FOREIGN KEY ("updated_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partners" ADD CONSTRAINT "partners_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partners" ADD CONSTRAINT "partners_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partners" ADD CONSTRAINT "partners_updated_by_user_id_users_id_fk" FOREIGN KEY ("updated_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "partner_contacts_partner_status_deleted_idx" ON "partner_contacts" USING btree ("partner_id","status","deleted_at");--> statement-breakpoint
CREATE UNIQUE INDEX "partner_contacts_one_primary" ON "partner_contacts" USING btree ("partner_id") WHERE "partner_contacts"."is_primary" AND "partner_contacts"."deleted_at" IS NULL AND "partner_contacts"."status" = 'active';--> statement-breakpoint
CREATE UNIQUE INDEX "partners_workspace_name_ci_unique" ON "partners" USING btree ("workspace_id",lower("name"));--> statement-breakpoint
CREATE INDEX "partners_workspace_status_deleted_idx" ON "partners" USING btree ("workspace_id","status","deleted_at");