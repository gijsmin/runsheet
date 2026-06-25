ALTER TABLE "files" DROP CONSTRAINT "files_kind_scope_check";--> statement-breakpoint
ALTER TABLE "files" ADD CONSTRAINT "files_kind_scope_check" CHECK ((
        "files"."kind" = 'workspace_logo'
        AND "files"."workspace_id" IS NOT NULL
        AND "files"."event_id" IS NULL
        AND "files"."user_id" IS NULL
      ) OR (
        "files"."kind" = 'event_image'
        AND "files"."workspace_id" IS NOT NULL
        AND "files"."event_id" IS NOT NULL
        AND "files"."user_id" IS NULL
      ) OR (
        "files"."kind" = 'user_avatar'
        AND "files"."user_id" IS NOT NULL
        AND "files"."workspace_id" IS NULL
        AND "files"."event_id" IS NULL
      ) OR (
        "files"."kind"::text = 'template_media'
        AND "files"."workspace_id" IS NOT NULL
        AND "files"."event_id" IS NOT NULL
        AND "files"."user_id" IS NULL
      ));