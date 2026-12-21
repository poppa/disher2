ALTER TABLE "recipe" ADD COLUMN "category_id" uuid;--> statement-breakpoint
ALTER TABLE "recipe" ADD CONSTRAINT "recipe_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."category"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "recipe_category_id_idx" ON "recipe" USING btree ("category_id");--> statement-breakpoint
ALTER TABLE "recipe" ADD CONSTRAINT "published_recipe_needs_category" CHECK ("recipe"."state" <> 'published' or "recipe"."category_id" is not null);