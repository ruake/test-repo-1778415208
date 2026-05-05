import { pgTable, text, integer, real, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const learningPathsTable = pgTable("learning_paths", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  estimatedHours: real("estimated_hours").notNull().default(10),
  difficulty: text("difficulty").notNull().default("intermediate"),
  channels: jsonb("channels").$type<string[]>().notNull().default([]),
  questionIds: jsonb("question_ids").$type<string[]>().notNull().default([]),
  milestones: jsonb("milestones").$type<Array<{ title: string; questionIds: string[] }>>().notNull().default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertLearningPathSchema = createInsertSchema(learningPathsTable).omit({ createdAt: true });
export type InsertLearningPath = z.infer<typeof insertLearningPathSchema>;
export type LearningPath = typeof learningPathsTable.$inferSelect;
