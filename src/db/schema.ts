import { pgTable, text, integer, boolean, timestamp, jsonb, bigint } from "drizzle-orm/pg-core";

export const savedLinks = pgTable("saved_links", {
  id: text("id").primaryKey(),
  url: text("url").notNull(),
  title: text("title").notNull(),
  platform: text("platform").notNull(),
  kind: text("kind").notNull(), // audio | video | pdf | image | playlist
  thumbnail: text("thumbnail"),
  author: text("author"),
  duration: integer("duration"),
  fileSize: bigint("file_size", { mode: "number" }),
  embedUrl: text("embed_url"),
  isPlaylist: boolean("is_playlist").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const playlists = pgTable("playlists", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").default(""),
  coverUrl: text("cover_url"),
  itemIds: jsonb("item_ids").$type<string[]>().default([]).notNull(),
  sourcePlatform: text("source_platform"),
  sourceUrl: text("source_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const userSettings = pgTable("user_settings", {
  id: text("id").primaryKey(), // "default"
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const errorLogs = pgTable("error_logs", {
  id: text("id").primaryKey(),
  code: text("code").notNull(),
  category: text("category").notNull(),
  message: text("message").notNull(),
  detail: text("detail"),
  context: jsonb("context").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
