import { spawn } from 'child_process'

// Circuit breaker state
let consecutiveFailures = 0
let circuitOpen = false
let circuitOpenTime = 0
const CIRCUIT_FAILURE_THRESHOLD = 5
const CIRCUIT_RESET_MS = 60_000

// AI refusal patterns - skip without retry
const REFUSAL_PATTERNS = [
  /i cannot|i can't|unable to|i'm not able to/i,
  /violates.*policy|content policy|terms of service/i,
  /harmful.*content|inappropriate.*content/i,
  /i don't.*generate|i won't.*generate/i,
]

function isRefusal(text: string): boolean {
  return REFUSAL_PATTERNS.some(p => p.test(text))
}

export async function callOpencode(prompt: string, model = 'opencode/gpt-5-nano'): Promise<string> {
  // Check circuit breaker
  if (circuitOpen) {
    const now = Date.now()
    if (now - circuitOpenTime > CIRCUIT_RESET_MS) {
      circuitOpen = false
      consecutiveFailures = 0
    } else {
      throw new Error('Circuit breaker open: too many consecutive failures')
    }
  }

  let lastError: Error | null = null

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const result = await callOpencodeOnce(prompt, model)

      // Check for AI refusal - skip without retry
      if (isRefusal(result)) {
        const refusalErr = new Error('AI refused to generate content')
        ;(refusalErr as any).isRefusal = true
        throw refusalErr
      }

      // Success - reset circuit breaker
      consecutiveFailures = 0
      circuitOpen = false
      return result
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err))

      // Don't retry on AI refusals
      if ((err as any).isRefusal) {
        throw lastError
      }

      // Wait before retry with exponential backoff
      if (attempt < 2) {
        await new Promise(r => setTimeout(r, 1000 * 2 ** attempt))
      }
    }
  }

  // All retries failed
  consecutiveFailures++
  if (consecutiveFailures >= CIRCUIT_FAILURE_THRESHOLD) {
    circuitOpen = true
    circuitOpenTime = Date.now()
  }

  throw lastError || new Error('Failed to call opencode after 3 attempts')
}

function callOpencodeOnce(prompt: string, model: string): Promise<string> {
  return new Promise((resolve, reject) => {
    let out = ''
    const proc = spawn('opencode', ['run', '--model', model, '--format', 'json', prompt], {
      env: { ...process.env, NODE_OPTIONS: '--max-old-space-size=512' },
      timeout: 300_000,
    })
    proc.stdout.on('data', (d: Buffer) => { out += d.toString() })
    proc.stderr.on('data', (d: Buffer) => { out += d.toString() })
    proc.on('close', code => out ? resolve(out) : reject(new Error(`opencode exited ${code}`)))
    proc.on('error', reject)
  })
}

export function parseResponse(raw: string): unknown | null {
  const lines = raw.split('\n').filter(l => l.trim())
  let text = ''
  for (const line of lines) {
    try {
      const e = JSON.parse(line) as Record<string, unknown>
      if (e['type'] === 'text') {
        const part = e['part'] as Record<string, unknown> | undefined
        text += (part?.['text'] as string) ?? ''
      }
    } catch { /* not a JSON event line */ }
  }
  text = text || raw
  if (!text.trim()) return null

  // Try direct JSON parse
  try { return JSON.parse(text.trim()) } catch { /* not direct JSON */ }

  // Extract from code block
  const m = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/)
  if (m?.[1]) try { return JSON.parse(m[1]) } catch { /* not valid JSON in block */ }

  // Extract first JSON object
  const s = text.indexOf('{')
  const e = text.lastIndexOf('}')
  if (s !== -1 && e > s) try { return JSON.parse(text.slice(s, e + 1)) } catch { /* not valid */ }

  return null
}
