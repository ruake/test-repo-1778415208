import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, renameSync } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'

const DATA_DIR = 'data'
const SLUGS_DIR = join(DATA_DIR, 'blog', 'slugs')
const BLOG_POSTS_PATH = join(DATA_DIR, 'blog-posts.json')

interface BlogPostMeta {
  id: string
  title: string
  slug: string
  excerpt: string
  channel: string
  tags: string[]
  readingTimeMinutes: number
  publishedAt: string
  qualityScore?: number
  body: string
}

/**
 * Reads all individual slug files from data/blog/slugs/ and produces
 * a single aggregated data/blog-posts.json index for the frontend.
 * This is the final assembly step for blog content.
 */
export async function serveBlogPosts(): Promise<BlogPostMeta[]> {
  if (!existsSync(SLUGS_DIR)) {
    mkdirSync(SLUGS_DIR, { recursive: true })
    writeJSON(BLOG_POSTS_PATH, [])
    return []
  }

  const files = readdirSync(SLUGS_DIR).filter(f => f.endsWith('.json'))
  const posts: BlogPostMeta[] = []

  for (const file of files) {
    const raw = readFileSync(join(SLUGS_DIR, file), 'utf8')
    try {
      const post = JSON.parse(raw) as Record<string, unknown>
      posts.push({
        id: (post.id as string) ?? file.replace('.json', ''),
        title: (post.title as string) ?? '',
        slug: (post.slug as string) ?? file.replace('.json', ''),
        excerpt: (post.excerpt as string) ?? (post.summary as string) ?? '',
        channel: (post.channel as string) ?? '',
        tags: (post.tags as string[]) ?? [],
        readingTimeMinutes: (post.readingTimeMinutes as number) ?? (post.readingTime as number) ?? 1,
        publishedAt: (post.publishedAt as string) ?? (post.generatedAt as string) ?? new Date().toISOString(),
        qualityScore: post.qualityScore as number | undefined,
        body: (post.body as string) ?? '',
      })
    } catch {
      console.warn(`Skipping invalid blog post file: ${file}`)
    }
  }

  // Sort by quality score descending, then by generatedAt descending
  posts.sort((a, b) => {
    const scoreDiff = (b.qualityScore ?? 0) - (a.qualityScore ?? 0)
    if (scoreDiff !== 0) return scoreDiff
    return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  })

  writeJSON(BLOG_POSTS_PATH, posts)
  return posts
}

function writeJSON(path: string, data: unknown) {
  const dir = path.split('/').slice(0, -1).join('/')
  if (dir) mkdirSync(dir, { recursive: true })

  const tmpPath = join(tmpdir(), `opencode-serve-${Date.now()}-${Math.random().toString(36).slice(2)}.json`)
  try {
    writeFileSync(tmpPath, JSON.stringify(data, null, 2))
    renameSync(tmpPath, path)
  } catch {
    writeFileSync(path, JSON.stringify(data, null, 2))
  }
}
