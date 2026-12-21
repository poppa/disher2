CREATE TABLE "recipe_slug" (
	"slug" text PRIMARY KEY NOT NULL,
	"recipe_id" uuid
);
--> statement-breakpoint
ALTER TABLE "recipe" ADD COLUMN "slug" text;--> statement-breakpoint
ALTER TABLE "recipe" ADD COLUMN "pending_slug" text;--> statement-breakpoint
ALTER TABLE "recipe_slug" ADD CONSTRAINT "recipe_slug_recipe_id_recipe_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipe"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "recipe_slug_recipe_id_idx" ON "recipe_slug" USING btree ("recipe_id");--> statement-breakpoint
ALTER TABLE "recipe" ADD CONSTRAINT "recipe_slug_unique" UNIQUE("slug");--> statement-breakpoint
DO $$
DECLARE
  item RECORD;
  base text;
  candidate text;
  suffix text;
  sequence_number integer;
BEGIN
  FOR item IN SELECT id, title FROM recipe WHERE state = 'published' ORDER BY id LOOP
    base := coalesce(nullif(rtrim(left(trim(both '-' FROM regexp_replace(
      lower(regexp_replace(normalize(item.title, NFKD), U&'[\0300-\036f]', '', 'g') COLLATE "C"),
      '[^a-z0-9]+', '-', 'g'
    )), 100), '-'), ''), 'recipe');
    IF base = 'drafts' OR base ~ '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$' THEN
      base := base || '-recipe';
    END IF;
    candidate := base;
    sequence_number := 2;
    WHILE EXISTS (SELECT 1 FROM recipe_slug WHERE slug = candidate) LOOP
      suffix := '-' || sequence_number;
      candidate := rtrim(left(base, 100 - length(suffix)), '-') || suffix;
      sequence_number := sequence_number + 1;
    END LOOP;
    INSERT INTO recipe_slug (slug, recipe_id) VALUES (candidate, item.id);
    UPDATE recipe SET slug = candidate WHERE id = item.id;
  END LOOP;
END $$;--> statement-breakpoint
ALTER TABLE "recipe" ADD CONSTRAINT "published_recipe_needs_slug" CHECK ("recipe"."state" <> 'published' or "recipe"."slug" is not null);
