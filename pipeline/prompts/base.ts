export function buildPrompt(role: string, instructions: string, schema: string, examples: string[] = []): string {
  return `${role}

INSTRUCTIONS:
${instructions}

Return ONLY valid JSON matching this exact structure:
${schema}
${examples.length ? `\nEXAMPLES:\n${examples.join('\n---\n')}` : ''}
Rules: output ONLY the raw JSON object. Do NOT write to files. Do NOT use any tools. Do NOT include markdown, code fences, or explanation. Output the JSON directly as plain text.`
}
