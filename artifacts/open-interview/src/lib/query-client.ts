const BASE = (import.meta.env.BASE_URL ?? '/').replace(/\/$/, '') + '/data'

async function fetchJSON<T>(path: string): Promise<T[]> {
  const res = await fetch(`${BASE}/${path}`)
  if (!res.ok) {
    if (res.status === 404) return []
    throw new Error(`Failed to fetch ${path}: ${res.status}`)
  }
  const data = await res.json()
  return Array.isArray(data) ? data : []
}

export interface LearningPath {
  id?: string
  type: 'learning_path'
  title: string
  description: string
  estimatedHours: number
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  channels: string[]
  milestones: Array<{ title: string; description: string; order: number }>
}

export interface CodingChallenge {
  id?: string
  type: 'coding_challenge'
  title: string
  description: string
  difficulty: 'easy' | 'medium' | 'hard' | 'expert'
  category: string
  solutionJs: string
  solutionPy: string
  testCases: Array<{ input: string; expected: string }>
  companies: string[]
}

export const learningPaths = () => fetchJSON<LearningPath>('learning-paths.json')
export const codingChallenges = () => fetchJSON<CodingChallenge>('coding-challenges.json')
