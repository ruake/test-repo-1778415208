import { pgTable, text, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const questionsTable = pgTable("questions", {
  id: text("id").primaryKey(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  tldr: text("tldr"),
  eli5: text("eli5"),
  channel: text("channel").notNull(),
  difficulty: text("difficulty").notNull().default("medium"),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  companies: jsonb("companies").$type<string[]>().notNull().default([]),
  diagram: text("diagram"),
  voiceKeywords: jsonb("voice_keywords").$type<string[]>().notNull().default([]),
  voiceSuitable: boolean("voice_suitable").notNull().default(false),
  relatedIds: jsonb("related_ids").$type<string[]>().notNull().default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertQuestionSchema = createInsertSchema(questionsTable).omit({ createdAt: true });
export type InsertQuestion = z.infer<typeof insertQuestionSchema>;
export type Question = typeof questionsTable.$inferSelect;
