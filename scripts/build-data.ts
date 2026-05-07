import { cpSync, readdirSync, readFileSync } from 'fs'
import { join } from 'path'
import { serveBlogPosts } from '../pipeline/stages/serve.ts'

// Aggregate blog posts from slugs into blog-posts.json
await serveBlogPosts()
console.log('✓ Aggregated blog posts → data/blog-posts.json')

// Copy data/ → client/public/data/
cpSync('data', 'client/public/data', { recursive: true })
console.log('✓ Copied data/ → client/public/data/')

// Validate all JSON files
let errors = 0
function validateDir(dir: string) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) { validateDir(path); continue }
    if (!entry.name.endsWith('.json')) continue
    try {
      JSON.parse(readFileSync(path, 'utf8'))
    } catch (e) {
      console.error(`✗ Invalid JSON: ${path}`, e)
      errors++
    }
  }
}

validateDir('data')
if (errors > 0) { console.error(`${errors} JSON validation errors`); process.exit(1) }
console.log('✓ All JSON files valid')
