import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'fs'
import { join } from 'path'

const CHANNEL_META: Record<string, { name: string; description: string; color: string; icon: string }> = {
  'system-design': { name: 'System Design', description: 'Architecture, scaling, distributed systems', color: '#7C3AED', icon: 'Layout' },
  'algorithms': { name: 'Algorithms', description: 'Data structures, complexity, problem-solving', color: '#06B6D4', icon: 'Code' },
  'frontend': { name: 'Frontend', description: 'HTML, CSS, JavaScript, browser APIs', color: '#34D399', icon: 'Monitor' },
  'backend': { name: 'Backend', description: 'Server-side, APIs, microservices', color: '#FBBF24', icon: 'Server' },
  'database': { name: 'Database', description: 'SQL, NoSQL, query optimization, design', color: '#FB7185', icon: 'Database' },
  'devops': { name: 'DevOps', description: 'CI/CD, infrastructure, monitoring', color: '#A78BFA', icon: 'Settings' },
  'kubernetes': { name: 'Kubernetes', description: 'Container orchestration, K8s concepts', color: '#F97316', icon: 'Box' },
  'aws': { name: 'AWS', description: 'Amazon Web Services cloud platform', color: '#FF9900', icon: 'Cloud' },
  'terraform': { name: 'Terraform', description: 'Infrastructure as Code', color: '#7B42BC', icon: 'FileCode' },
  'security': { name: 'Security', description: 'Cybersecurity, threat modeling, OWASP', color: '#EF4444', icon: 'Shield' },
  'sre': { name: 'SRE', description: 'Site reliability, SLIs, SLOs, error budgets', color: '#14B8A6', icon: 'Activity' },
  'ml-ai': { name: 'ML/AI', description: 'Machine learning, AI concepts, LLMs', color: '#EC4899', icon: 'Brain' },
  'networking': { name: 'Networking', description: 'TCP/IP, DNS, HTTP, load balancing', color: '#3B82F6', icon: 'Network' },
  'linux': { name: 'Linux', description: 'Linux administration, commands, internals', color: '#F59E0B', icon: 'Terminal' },
  'docker': { name: 'Docker', description: 'Containerization, Dockerfiles, Compose', color: '#2496ED', icon: 'Container' },
  'python': { name: 'Python', description: 'Python programming, idioms, patterns', color: '#3776AB', icon: 'FileText' },
  'javascript': { name: 'JavaScript', description: 'JS fundamentals, async, ES6+', color: '#F7DF1E', icon: 'FileJs' },
  'typescript': { name: 'TypeScript', description: 'Static types, generics, utility types', color: '#3178C6', icon: 'FileType' },
  'react': { name: 'React', description: 'React, hooks, state management, rendering', color: '#61DAFB', icon: 'Atom' },
  'behavioral': { name: 'Behavioral', description: 'STAR method, teamwork, leadership', color: '#A855F7', icon: 'Users' },
  'data-engineering': { name: 'Data Engineering', description: 'Pipelines, ETL, data warehousing', color: '#0891B2', icon: 'BarChart' },
}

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
      const meta = CHANNEL_META[channel] ?? { name: channel, description: `Interview questions for ${channel}`, color: '#6B7280', icon: 'HelpCircle' }
      return {
        id: channel,
        name: meta.name,
        description: meta.description,
        icon: meta.icon,
        color: meta.color,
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

  // Validate all exported JSON files
  const dataDir = join(DATA_DIR, 'meta')
  if (existsSync(dataDir)) {
    for (const file of readdirSync(dataDir).filter(f => f.endsWith('.json'))) {
      const path = join(dataDir, file)
      try { JSON.parse(readFileSync(path, 'utf8')) } catch (e) {
        console.error(`Invalid JSON: ${path}`, e)
        process.exit(1)
      }
    }
  }

  console.log('Export complete')
}

main().catch(e => { console.error(e); process.exit(1) })
