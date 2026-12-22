ALTER TABLE "recipe" ADD COLUMN "promotion_priority" integer;--> statement-breakpoint
ALTER TABLE "recipe" ADD CONSTRAINT "promotion_requires_publication" CHECK ("recipe"."promotion_priority" is null or "recipe"."state" = 'published');--> statement-breakpoint
ALTER TABLE "recipe" ADD CONSTRAINT "promotion_priority_in_range" CHECK ("recipe"."promotion_priority" between
    1 and 100);