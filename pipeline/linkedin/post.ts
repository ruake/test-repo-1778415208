import { writeFileSync, mkdirSync, readFileSync } from 'fs'
import { join } from 'path'
import sharp from 'sharp'
import { execFileSync } from 'child_process'
import { uploadImage, linkedInPost } from './client.js'

const CHANNEL_COLORS: Record<string, { bg: string; accent: string }> = {
  'system-design': { bg: '#1a1a2e', accent: '#7C3AED' },
  'kubernetes':    { bg: '#0d1b2a', accent: '#06B6D4' },
  'frontend':      { bg: '#1a0a2e', accent: '#F59E0B' },
  'backend':       { bg: '#0a1a1a', accent: '#34D399' },
  'devops':        { bg: '#1a1a0a', accent: '#FB7185' },
  'default':       { bg: '#0D0D10', accent: '#7C3AED' },
}

function generateIllustrationSVG(channel: string, title: string): string {
  const { bg, accent } = CHANNEL_COLORS[channel] ?? CHANNEL_COLORS['default']!
  const words = title.split(' ').slice(0, 6).join(' ')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="627" viewBox="0 0 1200 627">
  <rect width="1200" height="627" fill="${bg}"/>
  <defs>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="${accent}" stroke-width="0.3" opacity="0.3"/>
    </pattern>
  </defs>
  <rect width="1200" height="627" fill="url(#grid)"/>
  <rect x="80" y="80" width="16" height="16" fill="${accent}" opacity="0.8"/>
  <rect x="104" y="80" width="16" height="16" fill="${accent}" opacity="0.4"/>
  <rect x="80" y="104" width="16" height="16" fill="${accent}" opacity="0.4"/>
  <rect x="104" y="104" width="16" height="16" fill="${accent}" opacity="0.8"/>
  <line x1="96" y1="88" x2="200" y2="88" stroke="${accent}" stroke-width="2" opacity="0.5"/>
  <line x1="200" y1="88" x2="200" y2="160" stroke="${accent}" stroke-width="2" opacity="0.5"/>
  <rect x="192" y="80" width="16" height="16" fill="${accent}" opacity="0.6"/>
  <rect x="192" y="152" width="16" height="16" fill="${accent}" opacity="0.6"/>
  <rect x="0" y="0" width="8" height="627" fill="${accent}"/>
  <text x="100" y="340" font-family="monospace" font-size="42" font-weight="bold"
        fill="#EBEBF0" opacity="0.95">${words}</text>
  <rect x="100" y="370" width="${channel.length * 11 + 24}" height="32" rx="6" fill="${accent}" opacity="0.2"/>
  <text x="112" y="391" font-family="monospace" font-size="14" fill="${accent}">#${channel}</text>
  <text x="100" y="560" font-family="monospace" font-size="18" fill="#9898AE">Open Interview</text>
  <text x="100" y="585" font-family="monospace" font-size="13" fill="#5C5C72">openinterview.dev</text>
  <circle cx="1100" cy="100" r="80" fill="${accent}" opacity="0.05"/>
  <circle cx="1100" cy="100" r="50" fill="${accent}" opacity="0.08"/>
  <circle cx="1100" cy="100" r="20" fill="${accent}" opacity="0.15"/>
</svg>`
}

function buildLinkedInPostPrompt(input: {
  title: string; url: string; excerpt: string; channel: string; tags: string
}): string {
  return `You are a senior engineer writing a LinkedIn post about: "${input.title}"
Channel: ${input.channel}. Tags: ${input.tags}

Write an engaging story-style LinkedIn post (max 2800 chars).
- Hook: start with a real-world problem or surprising fact
- Body: 3-5 short paragraphs, technical but accessible
- End: call to action with URL: ${input.url}
- Include 3-5 hashtags from: ${input.tags}

Return ONLY JSON: { "text": "full post text with hashtags at end" }`
}

async function generateCopyWithOpencode(prompt: string): Promise<{ text: string } | null> {
  try {
    const result = execFileSync('opencode', ['--json', prompt], {
      encoding: 'utf8',
      maxBuffer: 10 * 1024 * 1024,
    })
    const parsed = JSON.parse(result)
    if (parsed.text) return { text: parsed.text }
    if (typeof parsed === 'string') {
      const match = parsed.match(/\{[\s\S]*"text"[\s\S]*\}/)
      if (match) return JSON.parse(match[0])
    }
    return null
  } catch {
    return null
  }
}

export async function publishPost(input: {
  title: string
  url: string
  excerpt: string
  channel: string
  tags: string
  dryRun?: boolean
}): Promise<void> {
  const prompt = buildLinkedInPostPrompt(input)
  const copy = await generateCopyWithOpencode(prompt)
  if (!copy?.text) throw new Error('Failed to generate post copy')

  const svg = generateIllustrationSVG(input.channel, input.title)

  mkdirSync('pipeline/tmp', { recursive: true })
  const pngPath = join('pipeline/tmp', `linkedin-${Date.now()}.png`)
  await sharp(Buffer.from(svg)).resize(1200, 627).png().toFile(pngPath)

  if (input.dryRun) {
    console.log('DRY RUN — Post copy:')
    console.log(copy.text.slice(0, 500))
    console.log(`\n[Image would be uploaded from ${pngPath}]`)
    return
  }

  const imageUrn = await uploadImage(pngPath)

  await linkedInPost({
    commentary: copy.text,
    content: {
      article: {
        source: input.url,
        title: input.title,
        thumbnail: imageUrn,
      },
    },
  })
}

if (process.argv[1]?.endsWith('post.ts') || process.argv[1]?.endsWith('post.js')) {
  const args = process.argv.slice(2)
  const postId = args[args.indexOf('--post-id') + 1]
  const dryRun = args.includes('--dry-run')

  if (!postId) {
    console.error('Usage: node pipeline/linkedin/post.ts --post-id <id> [--dry-run]')
    process.exit(1)
  }

  const posts = JSON.parse(readFileSync('data/blog/posts.json', 'utf8')) as Array<{
    id: string; title: string; slug: string; summary: string; channel: string; tags: string[]
  }>
  const post = posts.find(p => p.id === postId)
  if (!post) { console.error(`Post ${postId} not found`); process.exit(1) }

  await publishPost({
    title: post.title,
    url: `https://openinterview.dev/blog/${post.slug}`,
    excerpt: post.summary,
    channel: post.channel,
    tags: post.tags.join(', '),
    dryRun,
  })
}
