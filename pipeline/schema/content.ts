import { z } from 'zod'

const Meta = z.object({
  id:               z.string().optional(),
  type:             z.enum(['question', 'flashcard', 'blog_post', 'certification', 'coding_challenge']),
  sourcePromptHash: z.string().optional(),
  generatedAt:      z.string().datetime().optional(),
  qualityScore:     z.number().min(0).max(100).optional(),
})

export const QuestionSchema = Meta.extend({
  type:          z.literal('question'),
  question:      z.string().min(10).endsWith('?'),
  answer:        z.string().min(150).max(500),
  tldr:          z.string().min(20).max(150),
  eli5:          z.string().min(50).max(500),
  channel:       z.string(),
  difficulty:    z.enum(['easy', 'medium', 'hard', 'expert']),
  tags:          z.array(z.string()).max(8),
  companies:     z.array(z.string()).max(5),
  diagram:       z.string().nullable(),
  voiceKeywords: z.array(z.string()).max(10),
  voiceSuitable: z.boolean(),
  relatedIds:    z.array(z.string()).max(5).default([]),
})

export const FlashcardSchema = Meta.extend({
  type:       z.literal('flashcard'),
  front:      z.string().min(10).max(120),
  back:       z.string().min(20).max(400),
  channel:    z.string(),
  difficulty: z.enum(['easy', 'medium', 'hard']),
})

export const BlogPostSchema = Meta.extend({
  type:        z.literal('blog_post'),
  title:       z.string().min(20).max(100),
  slug:        z.string().regex(/^[a-z0-9-]+$/),
  summary:     z.string().min(50).max(300),
  body:        z.string().min(800),
  channel:     z.string(),
  tags:        z.array(z.string()).max(8),
  readingTime: z.number().int().min(1),
  sources:     z.array(z.object({ url: z.string().url(), title: z.string() })).max(10),
})

export const CertQuestionSchema = Meta.extend({
  type:         z.literal('certification'),
  certId:       z.string(),
  domain:       z.string(),
  question:     z.string().min(20),
  options:      z.tuple([z.string(), z.string(), z.string(), z.string()]),
  correctIndex: z.number().int().min(0).max(3),
  explanation:  z.string().min(100),
  difficulty:   z.enum(['easy', 'medium', 'hard']),
})

export const CodingChallengeSchema = Meta.extend({
  type:        z.literal('coding_challenge'),
  title:       z.string(),
  description: z.string().min(100),
  difficulty:  z.enum(['easy', 'medium', 'hard', 'expert']),
  category:    z.string(),
  solutionJs:  z.string().min(50),
  solutionPy:  z.string().min(50),
  testCases:   z.array(z.object({ input: z.string(), expected: z.string() })).min(3).max(8),
  companies:   z.array(z.string()).max(5),
})

export type Question        = z.infer<typeof QuestionSchema>
export type Flashcard       = z.infer<typeof FlashcardSchema>
export type BlogPost        = z.infer<typeof BlogPostSchema>
export type CertQuestion    = z.infer<typeof CertQuestionSchema>
export type CodingChallenge = z.infer<typeof CodingChallengeSchema>

const schemaMap = {
  question:         QuestionSchema,
  flashcard:        FlashcardSchema,
  blog_post:        BlogPostSchema,
  certification:    CertQuestionSchema,
  coding_challenge: CodingChallengeSchema,
} as const

export function getSchema(type: string): z.ZodTypeAny {
  const schema = schemaMap[type as keyof typeof schemaMap]
  if (!schema) throw new Error(`Unknown content type: ${type}`)
  return schema
}
