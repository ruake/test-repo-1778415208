import { runPipeline } from '../orchestrator.js'

export async function runDailyFlashcards(count = 10) {
  const channels = ['system-design', 'algorithms', 'frontend', 'backend', 'kubernetes', 'aws']
  for (let i = 0; i < count; i++) {
    const channel = channels[i % channels.length]
    await runPipeline({ type: 'flashcard', count: 1, channel })
  }
}

if (process.argv[1]?.endsWith('daily-flashcards.ts') || process.argv[1]?.endsWith('daily-flashcards.js')) {
  runDailyFlashcards().catch(e => { console.error(e); process.exit(1) })
}
