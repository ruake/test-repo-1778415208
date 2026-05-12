/**
 * Base prompt builder.
 * NOTE: Do NOT instruct the model to avoid tools — opencode's big-pickle model
 * naturally uses tool_use write events; parseResponse already handles both paths.
 */
export function buildPrompt(
  role: string,
  instructions: string,
  schema: string,
  examples: string[] = [],
): string {
  const exSection = examples.length
    ? `\nEXAMPLES (valid output format — study these carefully):\n${examples.join('\n---\n')}\n`
    : ''

  return `${role}

TASK:
${instructions}

OUTPUT FORMAT:
Return a single valid JSON object that exactly matches this structure:
${schema}
${exSection}
STRICT RULES:
- Output ONLY the raw JSON object — no markdown, no code fences, no explanation, no preamble.
- Every field shown is REQUIRED unless marked optional.
- String values must not be placeholder text like "string" or "TODO".
- Do not truncate or abbreviate any field.`
}
