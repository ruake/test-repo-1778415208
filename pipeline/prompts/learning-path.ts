import { buildPrompt } from './base.js'

const TOPICS = [
  'System Design', 'Frontend Engineering', 'Backend Engineering', 'DevOps & SRE',
  'Data Engineering', 'Machine Learning', 'Security Engineering', 'Mobile Development',
  'Cloud Architecture', 'Database Engineering',
]

export function buildLearningPathPrompt(topic?: string): string {
  const t = topic ?? TOPICS[Math.floor(Math.random() * TOPICS.length)]!
  return buildPrompt(
    `You are a senior engineering educator designing structured learning paths for software engineers.`,
    `Create ONE comprehensive learning path for: ${t}

Requirements:
- Practical, job-ready curriculum
- 4-8 milestones in logical progression order
- estimatedHours reflects realistic self-study time
- channels must be relevant technical domains`,
    JSON.stringify({
      title: 'Descriptive learning path title',
      description: '50-500 chars overview of what learners will achieve',
      estimatedHours: 40,
      difficulty: 'beginner|intermediate|advanced',
      channels: ['relevant-channel-1', 'relevant-channel-2'],
      milestones: [
        { title: 'Milestone title', description: 'What is covered and learned', order: 1 },
      ],
    }, null, 2)
  )
}
