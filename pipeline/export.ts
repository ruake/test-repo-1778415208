import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'fs'
import { join } from 'path'

const DATA_DIR = 'data'

function readJSON(path: string): unknown[] {
  if (!existsSync(path)) return []
  try { return JSON.parse(readFileSync(path, 'utf8')) } catch { return [] }
}

function writeJSON(path: string, data: unknown) {
  const dir = path.split('/').slice(0, -1).join('/')
  if (dir) mkdirSync(dir, { recursive: true })
  writeFileSync(path, JSON.stringify(data, null, 2))
}

async function exportChannelsMeta() {
  const questionsDir = join(DATA_DIR, 'questions')
  if (!existsSync(questionsDir)) return

  const channels = readdirSync(questionsDir)
    .filter(f => f.endsWith('.json'))
    .map(f => {
      const channel = f.replace('.json', '')
      const questions = readJSON(join(questionsDir, f)) as Array<{ difficulty: string }>
      return {
        id: channel,
        name: channel.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' '),
        description: `Interview questions for ${channel}`,
        icon: '💡',
        questionCount: questions.length,
        category: 'engineering',
      }
    })

  writeJSON(join(DATA_DIR, 'meta', 'channels.json'), channels)
  console.log(`Exported ${channels.length} channels`)
}

async function exportBlogMeta() {
  const posts = readJSON(join(DATA_DIR, 'blog', 'posts.json')) as Array<Record<string, unknown>>
  const meta = posts.map(({ body: _body, ...rest }) => rest)
  writeJSON(join(DATA_DIR, 'blog', 'posts.json'), meta)

  // Write individual slug files
  for (const post of posts) {
    if (post.slug) {
      writeJSON(join(DATA_DIR, 'blog', 'slugs', `${post.slug}.json`), post)
    }
  }
  console.log(`Exported ${posts.length} blog posts`)
}

async function main() {
  await exportChannelsMeta()
  await exportBlogMeta()
  console.log('Export complete')
}

main().catch(e => { console.error(e); process.exit(1) })
