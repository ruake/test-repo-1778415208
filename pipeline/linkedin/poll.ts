import { execFileSync } from 'child_process'
import { readFileSync, readdirSync } from 'fs'
import { linkedInPost } from './client.js'

function buildPollPrompt(input: {
  question: string; answer: string; channel: string
}): string {
  return `Convert this interview question into a LinkedIn poll.
Question: ${input.question}
Answer: ${input.answer}
Channel: ${input.channel}

Rules:
- Poll question: max 140 chars, ends with ?
- Exactly 4 options: one correct, three plausible distractors, max 30 chars each
- Intro text: 2-3 sentences why this matters for ${input.channel} engineers + 3 hashtags, max 600 chars total

Return ONLY JSON:
{
  "introText": "string",
  "pollQuestion": "string max 140 chars",
  "options": ["A", "B", "C", "D"],
  "correctIndex": 0
}`
}

async function generatePollWithOpencode(prompt: string): Promise<{
  introText: string; pollQuestion: string; options: string[]; correctIndex: number
} | null> {
  try {
    const result = execFileSync('opencode', ['--json', prompt], {
      encoding: 'utf8',
      maxBuffer: 10 * 1024 * 1024,
    })
    const parsed = JSON.parse(result)
    if (parsed.pollQuestion && parsed.options) return parsed
    if (typeof parsed === 'string') {
      const match = parsed.match(/\{[\s\S]*"pollQuestion"[\s\S]*\}/)
      if (match) return JSON.parse(match[0])
    }
    return null
  } catch {
    return null
  }
}

export async function publishPoll(input: {
  question: string
  answer: string
  channel: string
  duration?: 'ONE_DAY' | 'THREE_DAYS' | 'ONE_WEEK' | 'TWO_WEEKS'
  dryRun?: boolean
}): Promise<void> {
  const prompt = buildPollPrompt(input)
  const poll = await generatePollWithOpencode(prompt)

  if (!poll?.pollQuestion) throw new Error('Failed to generate poll')
  if (!Array.isArray(poll.options) || poll.options.length !== 4) {
    throw new Error('Poll must have exactly 4 options')
  }

  if (input.dryRun) {
    console.log('DRY RUN — Poll:')
    console.log(JSON.stringify(poll, null, 2))
    return
  }

  // LinkedIn polls do NOT support images — API limitation
  await linkedInPost({
    commentary: poll.introText,
    poll: {
      question: poll.pollQuestion,
      options: poll.options.map((text: string) => ({ text })),
      duration: input.duration ?? 'ONE_DAY',
    },
  })
}

if (process.argv[1]?.endsWith('poll.ts') || process.argv[1]?.endsWith('poll.js')) {
  const args = process.argv.slice(2)
  const questionId = args[args.indexOf('--question-id') + 1]
  const channel = args[args.indexOf('--channel') + 1]
  const dryRun = args.includes('--dry-run')

  let question: { question: string; answer: string; channel: string } | undefined

  if (questionId) {
    const files = readdirSync('data/questions').filter(f => f.endsWith('.json'))
    for (const file of files) {
      const questions = JSON.parse(readFileSync(`data/questions/${file}`, 'utf8')) as Array<{
        id: string; question: string; answer: string; channel: string
      }>
      question = questions.find(q => q.id === questionId)
      if (question) break
    }
  } else if (channel) {
    const questions = JSON.parse(
      readFileSync(`data/questions/${channel}.json`, 'utf8')
    ) as Array<{ question: string; answer: string; channel: string }>
    question = questions[Math.floor(Math.random() * questions.length)]
  } else {
    const files = readdirSync('data/questions').filter(f => f.endsWith('.json'))
    const file = files[Math.floor(Math.random() * files.length)]!
    const questions = JSON.parse(readFileSync(`data/questions/${file}`, 'utf8')) as Array<{
      question: string; answer: string; channel: string
    }>
    question = questions[Math.floor(Math.random() * questions.length)]
  }

  if (!question) {
    console.error('No question found')
    process.exit(1)
  }

  await publishPoll({
    question: question.question,
    answer: question.answer,
    channel: question.channel,
    dryRun,
  })
}
