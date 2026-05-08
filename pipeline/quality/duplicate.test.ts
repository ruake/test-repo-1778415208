import { describe, it, expect, beforeEach } from 'vitest'
import { isDuplicate, buildCorpus, clearCorpus } from './duplicate.js'

beforeEach(() => clearCorpus())

describe('isDuplicate', () => {
  it('returns false for first item (not a duplicate)', () => {
    const item = { id: '1', question: 'What is the CAP theorem in distributed systems?', answer: 'Consistency Availability Partition tolerance trade-offs', tldr: 'CAP theorem', tags: [] }
    expect(isDuplicate(item, 'question')).toBe(false)
  })

  it('returns true for near-identical content', () => {
    const item1 = { id: '1', question: 'What is the CAP theorem in distributed systems?', answer: 'Consistency Availability Partition tolerance trade-offs', tldr: 'CAP theorem', tags: [] }
    const item2 = { id: '2', question: 'What is the CAP theorem in distributed systems?', answer: 'Consistency Availability Partition tolerance trade-offs', tldr: 'CAP theorem', tags: [] }
    isDuplicate(item1, 'question')
    expect(isDuplicate(item2, 'question')).toBe(true)
  })

  it('returns false for clearly different content', () => {
    const item1 = { id: '1', question: 'What is the CAP theorem?', answer: 'Consistency Availability Partition', tldr: 'CAP', tags: [] }
    const item2 = { id: '2', front: 'What is React?', back: 'A JavaScript library for building user interfaces with components and virtual DOM' }
    isDuplicate(item1, 'question')
    expect(isDuplicate(item2, 'flashcard')).toBe(false)
  })

  it('does not cross-contaminate types', () => {
    const item = { id: '1', question: 'What is the CAP theorem?', answer: 'Consistency Availability Partition', tldr: 'CAP', tags: [], options: [] }
    isDuplicate(item, 'question')
    // Same text but different type should not be flagged
    const certItem = { id: '2', question: 'What is the CAP theorem?', options: ['Consistency Availability Partition'] }
    expect(isDuplicate(certItem, 'certification')).toBe(false)
  })

  it('handles blog_post type', () => {
    const post = { id: '1', title: 'Understanding microservices architecture patterns', summary: 'A deep dive into microservices', tags: ['microservices'] }
    expect(isDuplicate(post, 'blog_post')).toBe(false)
  })

  it('handles flashcard type', () => {
    const card = { id: '1', front: 'What is memoization?', back: 'Caching function results to avoid redundant computation' }
    expect(isDuplicate(card, 'flashcard')).toBe(false)
  })

  it('handles coding_challenge type', () => {
    const challenge = { id: '1', title: 'Two Sum', description: 'Given an array of integers find two numbers that add up to target' }
    expect(isDuplicate(challenge, 'coding_challenge')).toBe(false)
  })

  it('handles unknown type via JSON fallback', () => {
    const item = { id: '1', foo: 'bar baz qux something unique here' }
    expect(isDuplicate(item, 'unknown')).toBe(false)
  })

  it('handles item with no id', () => {
    const item = { question: 'What is TCP?', answer: 'Transmission Control Protocol reliable connection', tldr: 'TCP', tags: [] }
    expect(isDuplicate(item, 'question')).toBe(false)
  })
})

describe('buildCorpus', () => {
  it('pre-populates corpus so subsequent items are checked against it', () => {
    const existing = [
      { id: '1', question: 'What is the CAP theorem in distributed systems?', answer: 'Consistency Availability Partition tolerance', tldr: 'CAP theorem', tags: [] },
    ]
    buildCorpus(existing, 'question')

    const newItem = { id: '2', question: 'What is the CAP theorem in distributed systems?', answer: 'Consistency Availability Partition tolerance', tldr: 'CAP theorem', tags: [] }
    expect(isDuplicate(newItem, 'question')).toBe(true)
  })

  it('does not flag different content after buildCorpus', () => {
    const existing = [
      { id: '1', question: 'What is the CAP theorem?', answer: 'Consistency Availability Partition', tldr: 'CAP', tags: [] },
    ]
    buildCorpus(existing, 'question')

    const newItem = { id: '2', question: 'Explain Kubernetes pod scheduling and resource limits', answer: 'Kubernetes scheduler assigns pods to nodes based on resource requests and affinity rules', tldr: 'K8s scheduling', tags: [] }
    expect(isDuplicate(newItem, 'question')).toBe(false)
  })
})

describe('clearCorpus', () => {
  it('resets corpus so previously seen items are no longer duplicates', () => {
    const item = { id: '1', question: 'What is the CAP theorem?', answer: 'Consistency Availability Partition', tldr: 'CAP', tags: [] }
    isDuplicate(item, 'question')
    clearCorpus()
    expect(isDuplicate(item, 'question')).toBe(false)
  })
})
