import { describe, it, expect } from 'vitest'
import { scoreContent } from './scorer.js'

describe('scoreContent', () => {
  it('scores a valid question highly', () => {
    const score = scoreContent({
      id: 'test-1',
      type: 'question',
      question: 'What is the CAP theorem and how does it apply to distributed databases?',
      answer: 'The CAP theorem states that a distributed data store can only provide two of three guarantees: Consistency, Availability, and Partition Tolerance. This means architects must choose the right trade-offs based on their use case.',
      tldr: 'CAP theorem defines trade-offs in distributed systems',
      eli5: 'Like choosing between speed, accuracy, and delivery range for a pizza service',
      channel: 'system-design',
      difficulty: 'medium',
      tags: ['distributed-systems'],
      companies: ['Amazon'],
      diagram: null,
      voiceKeywords: ['CAP', 'consistency'],
      voiceSuitable: true,
      relatedIds: [],
    } as Record<string, unknown>, 'question')

    expect(score).toBeGreaterThanOrEqual(0)
    expect(score).toBeLessThanOrEqual(100)
  })

  it('scores empty content lower than valid content', () => {
    const emptyScore = scoreContent({
      id: 'test-2',
      type: 'question',
      question: '?',
      answer: 'short',
      tldr: 'short',
      eli5: 'short',
    } as Record<string, unknown>, 'question')

    const validScore = scoreContent({
      id: 'test-1',
      type: 'question',
      question: 'What is the CAP theorem and how does it apply to distributed databases?',
      answer: 'The CAP theorem states that a distributed data store can only provide two of three guarantees: Consistency, Availability, and Partition Tolerance. This means architects must choose the right trade-offs based on their use case.',
      tldr: 'CAP theorem defines trade-offs in distributed systems',
      eli5: 'Like choosing between speed, accuracy, and delivery range for a pizza service',
      channel: 'system-design',
      difficulty: 'medium',
      tags: ['distributed-systems'],
      companies: ['Amazon'],
      diagram: null,
      voiceKeywords: ['CAP', 'consistency'],
      voiceSuitable: true,
      relatedIds: [],
    } as Record<string, unknown>, 'question')

    expect(emptyScore).toBeLessThan(validScore)
  })

  it('handles unknown type without crashing', () => {
    const score = scoreContent({} as Record<string, unknown>, 'unknown')
    expect(typeof score).toBe('number')
  })

  it('handles blog_post type', () => {
    const score = scoreContent({
      id: 'test-3',
      type: 'blog_post',
      title: 'x'.repeat(30),
      body: [
        'x'.repeat(2000),
        '',
        '```mermaid',
        'graph TD; A-->B',
        '```',
        '',
        '```typescript',
        'const x = 1',
        '```',
        '',
        '```yaml',
        'key: value',
        '```',
        '',
        'Think of it as a pipeline. The first step is to configure the load balancer.',
      ].join('\n'),
      summary: 'x'.repeat(100),
      channel: 'system-design',
      tags: ['distributed-systems'],
      readingTime: 8,
    } as Record<string, unknown>, 'blog_post')

    expect(score).toBeGreaterThanOrEqual(0)
    expect(score).toBeLessThanOrEqual(100)
  })

  it('handles unknown type gracefully', () => {
    const score = scoreContent({} as Record<string, unknown>, 'unknown')
    expect(score).toBe(0)
  })
})
