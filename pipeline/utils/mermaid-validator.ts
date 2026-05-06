// Basic Mermaid syntax validator (no external deps)

const VALID_DIAGRAM_TYPES = [
  'graph', 'flowchart', 'sequenceDiagram', 'classDiagram', 'stateDiagram',
  'erDiagram', 'gantt', 'pie', 'gitGraph', 'mindmap', 'timeline',
]

export interface MermaidValidationResult {
  valid:   boolean
  error?:  string
  cleaned: string
}

export function validateMermaidDiagram(diagram: string): MermaidValidationResult {
  const trimmed = diagram.trim()

  if (!trimmed) {
    return { valid: false, error: 'Empty diagram', cleaned: '' }
  }

  // Check it starts with a known diagram type
  const firstLine = trimmed.split('\n')[0]?.trim() ?? ''
  const startsWithKnown = VALID_DIAGRAM_TYPES.some(t =>
    firstLine.toLowerCase().startsWith(t.toLowerCase())
  )

  if (!startsWithKnown) {
    return {
      valid:   false,
      error:   `Unknown diagram type: "${firstLine.slice(0, 30)}"`,
      cleaned: '',
    }
  }

  // Check for unbalanced brackets/braces (basic structural check)
  let depth = 0
  for (const ch of trimmed) {
    if (ch === '{' || ch === '[' || ch === '(') depth++
    if (ch === '}' || ch === ']' || ch === ')') depth--
    if (depth < 0) {
      return { valid: false, error: 'Unbalanced brackets', cleaned: '' }
    }
  }

  // Strip code fences if present
  const cleaned = trimmed
    .replace(/^```(?:mermaid)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim()

  return { valid: true, cleaned }
}
