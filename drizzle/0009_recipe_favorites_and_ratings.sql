CREATE TABLE "recipe_favorite" (
	"user_id" text NOT NULL,
	"recipe_id" uuid NOT NULL,
	CONSTRAINT "recipe_favorite_user_id_recipe_id_pk" PRIMARY KEY("user_id","recipe_id")
);
--> statement-breakpoint
CREATE TABLE "recipe_rating" (
	"user_id" text NOT NULL,
	"recipe_id" uuid NOT NULL,
	"half_points" integer NOT NULL,
	CONSTRAINT "recipe_rating_user_id_recipe_id_pk" PRIMARY KEY("user_id","recipe_id"),
	CONSTRAINT "recipe_rating_half_points_in_range" CHECK ("recipe_rating"."half_points" between
    2 and 10)
);
--> statement-breakpoint
ALTER TABLE "recipe_favorite" ADD CONSTRAINT "recipe_favorite_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_favorite" ADD CONSTRAINT "recipe_favorite_recipe_id_recipe_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipe"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_rating" ADD CONSTRAINT "recipe_rating_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_rating" ADD CONSTRAINT "recipe_rating_recipe_id_recipe_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipe"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "recipe_favorite_recipe_id_idx" ON "recipe_favorite" USING btree ("recipe_id");--> statement-breakpoint
CREATE INDEX "recipe_rating_recipe_id_idx" ON "recipe_rating" USING btree ("recipe_id");