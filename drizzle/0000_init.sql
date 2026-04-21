CREATE TABLE "attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"puzzle_date" date NOT NULL,
	"guess_title" text NOT NULL,
	"similarity" real,
	"attempt_number" integer,
	"is_solution" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "plays" (
	"user_id" uuid NOT NULL,
	"puzzle_date" date NOT NULL,
	"solved" boolean DEFAULT false,
	"attempts_count" integer DEFAULT 0,
	"solve_time_seconds" integer,
	"shared" boolean DEFAULT false,
	CONSTRAINT "plays_user_id_puzzle_date_pk" PRIMARY KEY("user_id","puzzle_date")
);
--> statement-breakpoint
CREATE TABLE "puzzles" (
	"date" date PRIMARY KEY NOT NULL,
	"movie_title" text NOT NULL,
	"movie_id" text,
	"year" integer,
	"embedding_model" text
);
--> statement-breakpoint
CREATE TABLE "streaks" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"current" integer DEFAULT 0,
	"longest" integer DEFAULT 0,
	"last_solved_date" date
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"country" text,
	"timezone" text,
	"anonymous_id" text,
	CONSTRAINT "users_anonymous_id_unique" UNIQUE("anonymous_id")
);
--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_puzzle_date_puzzles_date_fk" FOREIGN KEY ("puzzle_date") REFERENCES "public"."puzzles"("date") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plays" ADD CONSTRAINT "plays_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plays" ADD CONSTRAINT "plays_puzzle_date_puzzles_date_fk" FOREIGN KEY ("puzzle_date") REFERENCES "public"."puzzles"("date") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "streaks" ADD CONSTRAINT "streaks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;