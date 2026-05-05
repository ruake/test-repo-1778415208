import { pgTable, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const certificationsTable = pgTable("certifications", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  provider: text("provider").notNull(),
  description: text("description").notNull(),
  questionCount: integer("question_count").notNull().default(0),
  difficulty: text("difficulty").notNull().default("associate"),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const certificationQuestionsTable = pgTable("certification_questions", {
  id: text("id").primaryKey(),
  certId: text("cert_id").notNull().references(() => certificationsTable.id),
  question: text("question").notNull(),
  options: jsonb("options").$type<string[]>().notNull().default([]),
  correctIndex: integer("correct_index").notNull().default(0),
  explanation: text("explanation").notNull(),
  domain: text("domain"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertCertificationSchema = createInsertSchema(certificationsTable).omit({ createdAt: true });
export const insertCertificationQuestionSchema = createInsertSchema(certificationQuestionsTable).omit({ createdAt: true });
export type InsertCertification = z.infer<typeof insertCertificationSchema>;
export type InsertCertificationQuestion = z.infer<typeof insertCertificationQuestionSchema>;
export type Certification = typeof certificationsTable.$inferSelect;
export type CertificationQuestion = typeof certificationQuestionsTable.$inferSelect;
