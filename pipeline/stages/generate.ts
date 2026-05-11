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

export async function callOpencode(prompt: string, model = 'opencode/big-pickle'): Promise<string> {
  // Check circuit breaker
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

  console.log(`[generate] Calling opencode with model=${model}`)
  let lastError: Error | null = null

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const start = Date.now()
      const result = await callOpencodeOnce(prompt, model)
      const elapsed = ((Date.now() - start) / 1000).toFixed(1)
      console.log(`[generate] Response received (${elapsed}s, ${result.length} chars)`)

      // Check for AI refusal - skip without retry
      if (isRefusal(result)) {
        const refusalErr = new Error('AI refused to generate content')
        ;(refusalErr as any).isRefusal = true
        console.log('[generate] AI refusal detected')
        throw refusalErr
      }

      // Success - reset circuit breaker
      consecutiveFailures = 0
      circuitOpen = false
      return result
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err))

      if ((err as any).isRefusal) {
        throw lastError
      }

      console.log(`[generate] Attempt ${attempt + 1} failed: ${lastError.message}`)
      if (attempt < 2) {
        await new Promise(r => setTimeout(r, 1000 * 2 ** attempt))
      }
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
    console.log(`[generate] Spawning: ${OPENCODE_BIN} run --model ${model} --format json (prompt=${prompt.length} chars)`)
    const proc = spawn(OPENCODE_BIN, ['run', '--model', model, '--format', 'json', prompt], {
      env: { ...process.env, PATH: `${NPM_GLOBAL_BIN}:${PATH}`, NODE_OPTIONS: '--max-old-space-size=512' },
      timeout: 600_000,
    })
    proc.stdout.on('data', (d: Buffer) => {
      const chunk = d.toString()
      out += chunk
      console.log(`[generate] stdout chunk: ${chunk.slice(0, 200)}...`)
    })
    proc.stderr.on('data', (d: Buffer) => {
      const chunk = d.toString()
      errOut += chunk
      console.log(`[generate] stderr: ${chunk.slice(0, 200)}`)
    })
    proc.on('close', code => {
      console.log(`[generate] Process exited with code ${code}, stdout=${out.length} chars, stderr=${errOut.length} chars`)
      if (out) resolve(out)
      else reject(new Error(`opencode exited ${code}: ${errOut.slice(0, 200)}`))
    })
    proc.on('error', err => {
      console.log(`[generate] Spawn error: ${err.message}`)
      reject(err)
    })
  })
}

export function parseResponse(raw: string): unknown | null {
  const lines = raw.split('\n').filter(l => l.trim())
  let text = ''
  let toolContent: string | null = null

  for (const line of lines) {
    const stripped = line.startsWith('data: ') ? line.slice(6) : line
    try {
      const e = JSON.parse(stripped) as Record<string, unknown>
      if (e['type'] === 'text') {
        const part = e['part'] as Record<string, unknown> | undefined
        text += (part?.['text'] as string) ?? ''
      }
      // Handle tool_use events — big-pickle writes JSON content via write tool
      if (e['type'] === 'tool_use') {
        const tool = e['tool'] as string
        const state = e['state'] as Record<string, unknown> | undefined
        if (tool === 'write' && state?.input) {
          const input = state.input as Record<string, unknown>
          const content = input['content'] as string | undefined
          if (content) {
            toolContent = content
            console.log(`[parseResponse] Extracted content from tool_use write event (${content.length} chars)`)
          }
        }
      }
    } catch { /* not a JSON event line */ }
  }

  // Prefer tool_use content over text — big-pickle agent writes JSON to files
  if (toolContent) {
    text = toolContent
  } else {
    text = text || raw
  }

  if (!text.trim()) return null

  // Try direct JSON parse
  try { return JSON.parse(text.trim()) } catch { /* not direct JSON */ }

  // Extract from code block
  const m = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/)
  if (m?.[1]) try { return JSON.parse(m[1]) } catch { /* not valid JSON in block */ }

  // If text looks like it was just written to a file (starts with "Written to"), the JSON was in toolContent
  if (/^(Written|Saved|Created|Generated)\b/i.test(text.trim())) {
    console.log('[parseResponse] Response is a summary message, no embedded JSON found')
    return null
  }

  // Extract first balanced JSON object via brace counting
  const start = text.indexOf('{')
  if (start !== -1) {
    let depth = 0
    for (let i = start; i < text.length; i++) {
      if (text[i] === '{') depth++
      else if (text[i] === '}') { depth--; if (depth === 0) { try { return JSON.parse(text.slice(start, i + 1)) } catch { break } } }
    }
  }

  return null
}
