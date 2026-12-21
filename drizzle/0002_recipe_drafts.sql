CREATE TYPE "public"."ingredient_quantity_kind" AS ENUM('measured', 'count', 'qualitative');--> statement-breakpoint
CREATE TYPE "public"."recipe_state" AS ENUM('draft', 'published');--> statement-breakpoint
CREATE TABLE "recipe" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"state" "recipe_state" DEFAULT 'draft' NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"yield_text" text NOT NULL,
	"prep_minutes" integer,
	"cook_minutes" integer,
	"revision" integer DEFAULT 1 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recipe_prep_minutes_nonnegative" CHECK ("recipe"."prep_minutes" >= 0),
	CONSTRAINT "recipe_cook_minutes_nonnegative" CHECK ("recipe"."cook_minutes" >= 0)
);
--> statement-breakpoint
CREATE TABLE "recipe_ingredient" (
	"recipe_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"name" text NOT NULL,
	"quantity_kind" "ingredient_quantity_kind" NOT NULL,
	"amount" text NOT NULL,
	"unit" text,
	CONSTRAINT "recipe_ingredient_recipe_id_position_pk" PRIMARY KEY("recipe_id","position")
);
--> statement-breakpoint
CREATE TABLE "recipe_step" (
	"recipe_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"instruction" text NOT NULL,
	CONSTRAINT "recipe_step_recipe_id_position_pk" PRIMARY KEY("recipe_id","position")
);
--> statement-breakpoint
ALTER TABLE "recipe" ADD CONSTRAINT "recipe_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_ingredient" ADD CONSTRAINT "recipe_ingredient_recipe_id_recipe_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipe"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_step" ADD CONSTRAINT "recipe_step_recipe_id_recipe_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipe"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "recipe_owner_state_idx" ON "recipe" USING btree ("owner_id","state");