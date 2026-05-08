import { runPipeline } from '../orchestrator.js'

export async function runDailyFlashcards(count = 10) {
  const channels = ['system-design', 'algorithms', 'frontend', 'backend', 'kubernetes', 'aws']
  for (let i = 0; i < count; i++) {
    const channel = channels[i % channels.length]
    const flashcardPrompt = `You are creating a ${channel} technical flashcard for spaced repetition study. Create ONE flashcard. Front: a concise question or concept prompt (max 120 chars). Back: the key answer in 1-3 sentences (max 400 chars). Must be self-contained. Output JSON with fields: front (string max 120), back (string max 400), channel (exactly "${channel}"), difficulty (easy|medium|hard), tags (array of strings).`;
    await runPipeline({ type: 'flashcard', count: 1, channel, _prompt: flashcardPrompt })
  }
}

if (process.argv[1]?.endsWith('daily-flashcards.ts') || process.argv[1]?.endsWith('daily-flashcards.js')) {
  runDailyFlashcards().catch(e => { console.error(e); process.exit(1) })
}
