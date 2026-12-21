CREATE TABLE "recipe_ingredient_group" (
	"recipe_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "recipe_ingredient_group_recipe_id_position_pk" PRIMARY KEY("recipe_id","position")
);
--> statement-breakpoint
ALTER TABLE "recipe_ingredient" ADD COLUMN "group_position" integer;--> statement-breakpoint
ALTER TABLE "recipe_ingredient_group" ADD CONSTRAINT "recipe_ingredient_group_recipe_id_recipe_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipe"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_ingredient" ADD CONSTRAINT "recipe_ingredient_group_fk" FOREIGN KEY ("recipe_id","group_position") REFERENCES "public"."recipe_ingredient_group"("recipe_id","position") ON DELETE cascade ON UPDATE no action;