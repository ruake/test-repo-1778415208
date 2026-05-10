import { describe, it, expect } from 'vitest'
import { QuestionSchema, FlashcardSchema, BlogPostSchema, CertQuestionSchema, CodingChallengeSchema, getSchema } from './content.js'

describe('QuestionSchema', () => {
  it('validates a valid question', () => {
    const result = QuestionSchema.safeParse({
      id: 'q-test-123',
      type: 'question',
      sourcePromptHash: 'abc123',
      generatedAt: '2024-01-01T00:00:00Z',
      question: 'What is the CAP theorem?',
      answer: 'The CAP theorem states that a distributed data store can only provide two of the following three guarantees: Consistency, Availability, and Partition Tolerance. This is a fundamental trade-off in distributed systems design.',
      tldr: 'CAP theorem: pick 2 of 3 from Consistency, Availability, Partition Tolerance',
      eli5: 'Think of CAP like a pizza delivery service. You can have hot pizza fast (Availability), every pizza exactly as ordered (Consistency), or deliver anywhere even in bad weather (Partition Tolerance) - but not all three at once.',
      channel: 'system-design',
      difficulty: 'medium',
      tags: ['distributed-systems', 'cap-theorem'],
      companies: ['Amazon', 'Google'],
      diagram: null,
      voiceKeywords: ['CAP', 'consistency', 'availability', 'partition'],
      voiceSuitable: true,
      relatedIds: [],
    })
    expect(result.success).toBe(true)
  })

  it('rejects question without question mark', () => {
    const result = QuestionSchema.safeParse({
      id: 'q-test-456',
      type: 'question',
      sourcePromptHash: 'abc123',
      generatedAt: '2024-01-01T00:00:00Z',
      question: 'What is the CAP theorem',
      answer: 'x'.repeat(150),
      tldr: 'x'.repeat(20),
      eli5: 'x'.repeat(50),
      channel: 'system-design',
      difficulty: 'easy',
      tags: [],
      companies: [],
      diagram: null,
      voiceKeywords: [],
      voiceSuitable: false,
      relatedIds: [],
    })
    expect(result.success).toBe(false)
  })

  it('accepts optional sourcePromptHash', () => {
    const input = {
      id: 'q-test-789',
      type: 'question',
      generatedAt: '2024-01-01T00:00:00Z',
      question: 'How does DNS work?',
      answer: 'x'.repeat(150),
      tldr: 'x'.repeat(20),
      eli5: 'x'.repeat(50),
      channel: 'networking',
      difficulty: 'easy',
      tags: [],
      companies: [],
      diagram: null,
      voiceKeywords: [],
      voiceSuitable: false,
    }
    expect(QuestionSchema.safeParse(input).success).toBe(true)
  })
})

describe('FlashcardSchema', () => {
  it('validates a valid flashcard', () => {
    const result = FlashcardSchema.safeParse({
      id: 'fc-test-123',
      type: 'flashcard',
      sourcePromptHash: 'abc123',
      generatedAt: '2024-01-01T00:00:00Z',
      front: 'What is a closure?',
      back: 'x'.repeat(20),
      channel: 'javascript',
      difficulty: 'medium',
    })
    expect(result.success).toBe(true)
  })
})

describe('BlogPostSchema', () => {
  it('validates a valid blog post', () => {
    const result = BlogPostSchema.safeParse({
      id: 'bp-test-123',
      type: 'blog_post',
      sourcePromptHash: 'abc123',
      generatedAt: '2024-01-01T00:00:00Z',
      title: 'x'.repeat(30),
      slug: 'understanding-cap-theorem',
      summary: 'x'.repeat(100),
      body: 'x'.repeat(2000),
      channel: 'system-design',
      tags: [],
      readingTime: 5,
      sources: [],
    })
    expect(result.success).toBe(true)
  })

  it('rejects invalid slug', () => {
    const result = BlogPostSchema.safeParse({
      id: 'bp-test-456',
      type: 'blog_post',
      sourcePromptHash: 'abc123',
      generatedAt: '2024-01-01T00:00:00Z',
      title: 'x'.repeat(30),
      slug: 'Invalid Slug!',
      summary: 'x'.repeat(100),
      body: 'x'.repeat(2000),
      channel: 'system-design',
      tags: [],
      readingTime: 3,
      sources: [],
    })
    expect(result.success).toBe(false)
  })
})

describe('CertQuestionSchema', () => {
  it('validates a valid certification question', () => {
    const result = CertQuestionSchema.safeParse({
      id: 'cert-test-123',
      type: 'certification',
      sourcePromptHash: 'abc123',
      generatedAt: '2024-01-01T00:00:00Z',
      certId: 'aws-saa',
      domain: 'Compute',
      question: 'What does EC2 stand for?',
      options: ['Elastic Compute Cloud', 'Elastic Container Service', 'Amazon EC2', 'None'],
      correctIndex: 0,
      explanation: 'x'.repeat(100),
      difficulty: 'easy',
    })
    expect(result.success).toBe(true)
  })
})

describe('CodingChallengeSchema', () => {
  it('validates a valid coding challenge', () => {
    const result = CodingChallengeSchema.safeParse({
      id: 'cc-test-123',
      type: 'coding_challenge',
      sourcePromptHash: 'abc123',
      generatedAt: '2024-01-01T00:00:00Z',
      title: 'Two Sum',
      description: 'x'.repeat(100),
      difficulty: 'easy',
      category: 'Arrays',
      solutionJs: 'x'.repeat(50),
      solutionPy: 'x'.repeat(50),
      testCases: Array(3).fill({ input: '[1,2,3], 5', expected: '[0,2]' }),
      companies: [],
    })
    expect(result.success).toBe(true)
  })
})

describe('getSchema', () => {
  it('returns correct schema for known types', () => {
    expect(getSchema('question')).toBe(QuestionSchema)
    expect(getSchema('flashcard')).toBe(FlashcardSchema)
    expect(getSchema('blog_post')).toBe(BlogPostSchema)
    expect(getSchema('certification')).toBe(CertQuestionSchema)
    expect(getSchema('coding_challenge')).toBe(CodingChallengeSchema)
  })

  it('throws for unknown type', () => {
    expect(() => getSchema('unknown')).toThrow('Unknown content type')
  })
})
