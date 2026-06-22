import { pgTable, text, serial, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const jobsTable = pgTable("jobs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  videoUrl: text("video_url").notNull(),
  style: text("style").notNull(),
  clipLength: text("clip_length").notNull(),
  faceTracking: boolean("face_tracking").notNull().default(true),
  autoReframe: boolean("auto_reframe").notNull().default(true),
  captionType: text("caption_type").notNull().default("dynamic"),
  outputFormat: text("output_format").notNull().default("9:16"),
  clipQuantity: text("clip_quantity").notNull().default("best"),
  status: text("status").notNull().default("pending"),
  clipsGenerated: integer("clips_generated").notNull().default(0),
  errorMessage: text("error_message"),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertJobSchema = createInsertSchema(jobsTable).omit({ id: true, createdAt: true });
export type InsertJob = z.infer<typeof insertJobSchema>;
export type Job = typeof jobsTable.$inferSelect;
