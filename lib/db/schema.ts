import {
  boolean,
  date,
  integer,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  country: text("country"),
  timezone: text("timezone"),
  anonymousId: text("anonymous_id").unique(),
});

export const puzzles = pgTable("puzzles", {
  date: date("date", { mode: "date" }).primaryKey(),
  movieTitle: text("movie_title").notNull(),
  movieId: text("movie_id"),
  year: integer("year"),
  embeddingModel: text("embedding_model"),
});

export const attempts = pgTable("attempts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  puzzleDate: date("puzzle_date", { mode: "date" })
    .notNull()
    .references(() => puzzles.date, { onDelete: "cascade" }),
  guessTitle: text("guess_title").notNull(),
  similarity: real("similarity"),
  attemptNumber: integer("attempt_number"),
  isSolution: boolean("is_solution").default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const plays = pgTable(
  "plays",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    puzzleDate: date("puzzle_date", { mode: "date" })
      .notNull()
      .references(() => puzzles.date, { onDelete: "cascade" }),
    solved: boolean("solved").default(false),
    attemptsCount: integer("attempts_count").default(0),
    solveTimeSeconds: integer("solve_time_seconds"),
    shared: boolean("shared").default(false),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.userId, t.puzzleDate] }),
  }),
);

export const streaks = pgTable("streaks", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  current: integer("current").default(0),
  longest: integer("longest").default(0),
  lastSolvedDate: date("last_solved_date", { mode: "date" }),
});
