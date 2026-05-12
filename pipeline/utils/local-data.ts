/**
 * Local file-based data reader for pipeline prompts.
 * Used as a DB-free fallback to retrieve recent content for deduplication context.
 */
import { readFileSync, existsSync, readdirSync } from 'fs'
import { join } from 'path'

const DATA_DIR = process.env.DATA_DIR ?? join(process.cwd(), 'data')

function safeReadJSON<T>(path: string): T[] {
  if (!existsSync(path)) return []
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as T[]
  } catch {
    return []
  }
}

/** Return up to `limit` recent question strings for a given channel. */
export function getRecentQuestions(channel: string, limit = 20): string[] {
  const path = join(DATA_DIR, 'questions', `${channel}.json`)
  const items = safeReadJSON<Record<string, unknown>>(path)
  return items
    .slice(-limit)
    .map(i => (i['question'] as string) ?? '')
    .filter(Boolean)
}

/** Return up to `limit` recent blog post titles for a given channel. */
export function getRecentBlogTitles(channel: string, limit = 10): string[] {
  const path = join(DATA_DIR, 'blog', 'posts.json')
  const items = safeReadJSON<Record<string, unknown>>(path)
  return items
    .filter(i => i['channel'] === channel)
    .slice(-limit)
    .map(i => (i['title'] as string) ?? '')
    .filter(Boolean)
}

/** Return up to `limit` recent coding challenge titles for a given category. */
export function getRecentChallengeTitles(category: string, limit = 10): string[] {
  const path = join(DATA_DIR, 'coding-challenges.json')
  const items = safeReadJSON<Record<string, unknown>>(path)
  return items
    .filter(i => i['category'] === category)
    .slice(-limit)
    .map(i => (i['title'] as string) ?? '')
    .filter(Boolean)
}

/** Return all existing questions for a channel (for corpus preloading). */
export function getAllQuestionsForChannel(channel: string): Record<string, unknown>[] {
  const path = join(DATA_DIR, 'questions', `${channel}.json`)
  return safeReadJSON<Record<string, unknown>>(path)
}

/** Return all existing questions across all channels. */
export function getAllQuestions(): Record<string, unknown>[] {
  const allPath = join(DATA_DIR, 'questions', 'all.json')
  if (existsSync(allPath)) {
    return safeReadJSON<Record<string, unknown>>(allPath)
  }

  // Fallback: scan individual channel files
  const questionsDir = join(DATA_DIR, 'questions')
  if (!existsSync(questionsDir)) return []

  const items: Record<string, unknown>[] = []
  for (const file of readdirSync(questionsDir)) {
    if (file.endsWith('.json') && file !== 'all.json' && file !== 'due.json') {
      items.push(...safeReadJSON<Record<string, unknown>>(join(questionsDir, file)))
    }
  }
  return items
}


/** Return all existing flashcards. */
export function getAllFlashcards(): Record<string, unknown>[] {
  return safeReadJSON<Record<string, unknown>>(join(DATA_DIR, 'flashcards', 'all.json'))
}

/** Return all existing blog posts (metadata only). */
export function getAllBlogPosts(): Record<string, unknown>[] {
  return safeReadJSON<Record<string, unknown>>(join(DATA_DIR, 'blog', 'posts.json'))
}

/** Return all existing coding challenges. */
export function getAllCodingChallenges(): Record<string, unknown>[] {
  return safeReadJSON<Record<string, unknown>>(join(DATA_DIR, 'coding-challenges.json'))
}

/** Return a random sample of `n` items from an array. */
export function sample<T>(arr: T[], n: number): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j]!, copy[i]!]
  }
  return copy.slice(0, n)
}
