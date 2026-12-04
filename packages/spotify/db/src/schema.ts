import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const syncState = sqliteTable("sync_state", {
  id: text("id").primaryKey(),
  cursor: text("cursor"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export const plays = sqliteTable("plays", {
  id: text("id").primaryKey(),
  trackId: text("track_id").notNull(),
  playedAt: integer("played_at", { mode: "timestamp_ms" }).notNull(),
});
