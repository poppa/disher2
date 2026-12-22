CREATE TABLE "recipe_tag" (
	"key" text PRIMARY KEY NOT NULL,
	"published_name" text
);
--> statement-breakpoint
CREATE TABLE "recipe_tag_assignment" (
	"recipe_id" uuid NOT NULL,
	"tag_key" text NOT NULL,
	"name" text NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "recipe_tag_assignment_recipe_id_tag_key_pk" PRIMARY KEY("recipe_id","tag_key")
);
--> statement-breakpoint
ALTER TABLE "recipe_tag_assignment" ADD CONSTRAINT "recipe_tag_assignment_recipe_id_recipe_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipe"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_tag_assignment" ADD CONSTRAINT "recipe_tag_assignment_tag_key_recipe_tag_key_fk" FOREIGN KEY ("tag_key") REFERENCES "public"."recipe_tag"("key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "recipe_tag_assignment_tag_key_idx" ON "recipe_tag_assignment" USING btree ("tag_key");