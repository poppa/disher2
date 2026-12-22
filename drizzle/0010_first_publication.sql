ALTER TABLE "recipe" ADD COLUMN "first_published_at" timestamp with time zone;--> statement-breakpoint
-- A retained slug identifies a previously published draft. A pending slug alone does not.
UPDATE "recipe" SET "first_published_at" = "updated_at"
WHERE "state" = 'published' OR "slug" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "recipe" ADD CONSTRAINT "published_recipe_needs_first_publication" CHECK ("recipe"."state" <> 'published' or "recipe"."first_published_at" is not null);
