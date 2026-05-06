export function buildPrompt(role: string, instructions: string, schema: string, examples: string[] = []): string {
  return `${role}

INSTRUCTIONS:
${instructions}

Return ONLY valid JSON matching this exact structure:
${schema}
${examples.length ? `\nEXAMPLES:\n${examples.join('\n---\n')}` : ''}
Rules: output ONLY the JSON object, no markdown, no explanation.`
}
