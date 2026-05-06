import { runPipeline } from '../orchestrator.js'

const CHANNELS = ['system-design', 'kubernetes', 'aws', 'frontend', 'backend', 'devops', 'security', 'ml-ai']

export async function runDailyBlog(count = 3) {
  for (let i = 0; i < count; i++) {
    const channel = CHANNELS[i % CHANNELS.length]
    await runPipeline({ type: 'blog_post', count: 1, channel })
  }
}

if (process.argv[1]?.endsWith('daily-blog.ts') || process.argv[1]?.endsWith('daily-blog.js')) {
  runDailyBlog().catch(e => { console.error(e); process.exit(1) })
}
