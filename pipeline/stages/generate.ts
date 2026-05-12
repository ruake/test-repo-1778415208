import { spawn } from 'child_process'

// Circuit breaker state
let consecutiveFailures = 0
let circuitOpen = false
let circuitOpenTime = 0
const CIRCUIT_FAILURE_THRESHOLD = 5
const CIRCUIT_RESET_MS = 60_000

// AI refusal patterns — skip without retry
const REFUSAL_PATTERNS = [
  /i cannot|i can't|unable to|i'm not able to/i,
  /violates.*policy|content policy|terms of service/i,
  /harmful.*content|inappropriate.*content/i,
  /i don't.*generate|i won't.*generate/i,
]

function isRefusal(text: string): boolean {
  return REFUSAL_PATTERNS.some(p => p.test(text))
}

export async function callOpencode(prompt: string, model = 'opencode/big-pickle'): Promise<string> {
  if (circuitOpen) {
    const now = Date.now()
    if (now - circuitOpenTime > CIRCUIT_RESET_MS) {
      circuitOpen = false
      consecutiveFailures = 0
      console.log('[generate] Circuit breaker reset')
    } else {
      throw new Error('Circuit breaker open: too many consecutive failures')
    }
  }

  console.log(`[generate] model=${model} prompt=${prompt.length}chars`)
  let lastError: Error | null = null

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const start = Date.now()
      const result = await callOpencodeOnce(prompt, model)
      const elapsed = ((Date.now() - start) / 1000).toFixed(1)
      console.log(`[generate] Response received in ${elapsed}s (${result.length} chars raw)`)

      if (isRefusal(result)) {
        const refusalErr = new Error('AI refused to generate content')
        ;(refusalErr as any).isRefusal = true
        console.log('[generate] AI refusal detected, skipping retries')
        throw refusalErr
      }

      consecutiveFailures = 0
      circuitOpen = false
      return result
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err))
      if ((err as any).isRefusal) throw lastError
      console.log(`[generate] Attempt ${attempt + 1}/3 failed: ${lastError.message}`)
      if (attempt < 2) await new Promise(r => setTimeout(r, 1000 * 2 ** attempt))
    }
  }

  consecutiveFailures++
  if (consecutiveFailures >= CIRCUIT_FAILURE_THRESHOLD) {
    circuitOpen = true
    circuitOpenTime = Date.now()
    console.log('[generate] Circuit breaker opened')
  }

  throw lastError || new Error('Failed to call opencode after 3 attempts')
}

const NPM_GLOBAL_BIN = '/home/runner/workspace/.config/npm/node_global/bin'
const OPENCODE_BIN = process.env.OPENCODE_PATH || `${NPM_GLOBAL_BIN}/opencode`

function callOpencodeOnce(prompt: string, model: string): Promise<string> {
  return new Promise((resolve, reject) => {
    let out = ''
    let errOut = ''
    const PATH = process.env.PATH || ''

    const proc = spawn(
      OPENCODE_BIN,
      ['run', '--model', model, '--format', 'json', prompt],
      {
        env: { ...process.env, PATH: `${NPM_GLOBAL_BIN}:${PATH}`, NODE_OPTIONS: '--max-old-space-size=512' },
        timeout: 600_000,
      },
    )

    proc.stdout.on('data', (d: Buffer) => { out += d.toString() })
    proc.stderr.on('data', (d: Buffer) => {
      const chunk = d.toString()
      errOut += chunk
      // Only log stderr if it looks like an actual error, not progress output
      if (/error|warn|fail/i.test(chunk)) {
        console.log(`[generate] stderr: ${chunk.slice(0, 300)}`)
      }
    })
    proc.on('close', code => {
      if (out.trim()) resolve(out)
      else reject(new Error(`opencode exited ${code}: ${errOut.slice(0, 300)}`))
    })
    proc.on('error', err => {
      console.log(`[generate] Spawn error: ${err.message}`)
      reject(err)
    })
  })
}

// ── Response parser ───────────────────────────────────────────────────────────
// opencode --format json emits NDJSON events. Each line is a JSON object:
//   { type: "text", part: { text: "..." } }          — assistant text output
//   { type: "tool_use", tool: "write",   state: { input: { content: "..." } } }
//   { type: "tool_use", tool: "edit",    state: { input: { content: "..." } } }
//   { type: "tool_use", tool: "str_replace_editor", state: { input: { new_str: "..." } } }
// We prefer tool_use content (structured JSON written to a file) over raw text.

export function parseResponse(raw: string): unknown | null {
  const lines = raw.split('\n').filter(l => l.trim())
  let textAccum = ''
  let toolContent: string | null = null

  for (const line of lines) {
    const stripped = line.startsWith('data: ') ? line.slice(6) : line
    try {
      const e = JSON.parse(stripped) as Record<string, unknown>

      if (e['type'] === 'text') {
        const part = e['part'] as Record<string, unknown> | undefined
        textAccum += (part?.['text'] as string) ?? ''
      }

      if (e['type'] === 'tool_use') {
        const tool = e['tool'] as string
        const state = e['state'] as Record<string, unknown> | undefined
        const input = state?.['input'] as Record<string, unknown> | undefined
        if (!input) continue

        // write tool: input.content holds the full file content
        if (tool === 'write' && typeof input['content'] === 'string') {
          toolContent = input['content']
        }
        // edit / str_replace_editor: input.new_str or input.content
        if ((tool === 'edit' || tool === 'str_replace_editor') && typeof input['new_str'] === 'string') {
          toolContent = input['new_str']
        }
        if (typeof input['content'] === 'string' && !toolContent) {
          toolContent = input['content']
        }
      }
    } catch { /* not a JSON event line — skip */ }
  }

  // Prefer tool content (structured JSON) over raw text stream
  const text = (toolContent || textAccum || raw).trim()
  if (!text) return null

  // 1. Direct parse
  try { return JSON.parse(text) } catch { /* fall through */ }

  // 2. Strip code fences
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/)
  if (fenced?.[1]) try { return JSON.parse(fenced[1]) } catch { /* fall through */ }

  // 3. Balanced-brace extraction (handles leading/trailing prose)
  const objStart = text.indexOf('{')
  const arrStart = text.indexOf('[')
  const start = objStart === -1 ? arrStart : arrStart === -1 ? objStart : Math.min(objStart, arrStart)
  const closer = text[start] === '{' ? ['{', '}'] : ['[', ']']

  if (start !== -1) {
    let depth = 0
    for (let i = start; i < text.length; i++) {
      if (text[i] === closer[0]) depth++
      else if (text[i] === closer[1]) {
        depth--
        if (depth === 0) {
          try { return JSON.parse(text.slice(start, i + 1)) } catch { break }
        }
      }
    }
  }

  console.log(`[parseResponse] Could not extract JSON from response (${text.length} chars):\n  ${text.slice(0, 200)}`)
  return null
}
