CREATE TABLE "boosts" (
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"age" text,
	"day" text,
	"pct" integer NOT NULL,
	CONSTRAINT "boosts_user_id_created_at_pk" PRIMARY KEY("user_id","created_at")
);
--> statement-breakpoint
ALTER TABLE "boosts" ADD CONSTRAINT "boosts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;