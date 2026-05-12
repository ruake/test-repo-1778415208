/**
 * Self-critique prompts.
 * The model reviews its own output, flags problems, and optionally
 * returns a corrected version. Output is always a CritiqueResult JSON.
 */

export interface CritiqueResult {
  pass: boolean
  score: number            // 0-100 quality judgement
  issues: string[]         // specific problems found (empty if none)
  revised?: Record<string, unknown>  // corrected item (only when pass=true + issues found)
}

// ── Type-specific review checklists ──────────────────────────────────────────

const CHECKLISTS: Record<string, string> = {
  question: `
CHECK every single one of these:
1. FACTUAL ACCURACY — Is the answer technically correct? (e.g., no wrong command names, no confused terminology)
2. SCENARIO REALISM — Does the question describe a realistic engineering situation?
3. ANSWER COMPLETENESS — Does the answer cover the core trade-offs and not just list buzzwords?
4. TLDR QUALITY — Does the tldr start with an action verb and summarise the answer, not repeat the question?
5. ELI5 QUALITY — Does the eli5 use a concrete real-world analogy? Zero technical jargon?
6. TAGS RELEVANCE — Are all tags specific technical terms (not generic words like "system" or "design")?
7. VOICE SUITABILITY — Is voiceSuitable correctly set (false if answer contains code, commands, or math)?
8. MERMAID VALIDITY — If diagram is non-null, does it start with a known Mermaid type keyword?`,

  flashcard: `
CHECK every single one of these:
1. FRONT PRECISION — Is the front question unambiguous and answerable from memory?
2. BACK COMPLETENESS — Does the back give a complete, self-contained answer (no "see above")?
3. BACK LENGTH — Is the back ≤ 400 chars? If longer, trim without losing accuracy.
4. FACTUAL ACCURACY — Is the back technically correct?
5. DIFFICULTY CALIBRATION — Is the difficulty level honest? (easy = any mid-level dev, hard = 5+ yrs experience)`,

  blog_post: `
CHECK every single one of these:
1. TITLE SPECIFICITY — Does the title describe a concrete concept, not just "Introduction to X"?
2. BODY LENGTH — Is the body at least 1500 words of substantive content?
3. MERMAID PRESENT — Does the body contain at least one \`\`\`mermaid block?
4. CODE BLOCKS — Does the body contain ≥2 fenced code blocks with real, runnable code?
5. ANALOGY PRESENT — Is there at least one "imagine..." / "think of it as..." analogy?
6. CASE STUDY — Is there a reference to a real company (e.g., Discord, Netflix, Stripe)?
7. SOURCES REAL — Are the source URLs plausible real URLs (not made-up paths)?`,

  coding_challenge: `
CHECK every single one of these:
1. SOLUTION CORRECTNESS — Does solutionJs actually solve the described problem?
2. PYTHON EQUIVALENCE — Is solutionPy logically equivalent to solutionJs?
3. TEST COVERAGE — Do the test cases cover: happy path, edge case, and at least one stress test?
4. REAL-WORLD FRAMING — Is the description a real engineering scenario (not "given an array, find X")?
5. DIFFICULTY HONESTY — Is the difficulty accurate?`,

  certification: `
CHECK every single one of these:
1. QUESTION CLARITY — Is the question unambiguous?
2. CORRECT ANSWER — Is the option at correctIndex actually correct?
3. DISTRACTORS QUALITY — Are the wrong options plausible (not obviously wrong)?
4. EXPLANATION — Does the explanation justify why the correct answer is right AND why others are wrong?`,
}

const FALLBACK_CHECKLIST = `
CHECK: factual accuracy, completeness, and whether the output matches the expected schema.`

// ── Prompt builder ────────────────────────────────────────────────────────────

export function buildCritiquePrompt(item: Record<string, unknown>, type: string): string {
  const checklist = CHECKLISTS[type] ?? FALLBACK_CHECKLIST

  return `You are a ruthlessly accurate technical editor. Your job is to catch mistakes and improve quality.

ITEM TO REVIEW (type: ${type}):
${JSON.stringify(item, null, 2)}

REVIEW CHECKLIST:
${checklist}

DECISION RULES:
- Set pass=false if ANY of these are true:
    • A factual error exists (wrong answer, misnamed command, incorrect claim)
    • A required field is missing, empty, or filled with placeholder text
    • The item would embarrass a senior engineer if published
- Set pass=true if the item is factually correct and good enough to publish, even if minor polish would help.
- If pass=true AND you found real issues: include a "revised" field with the corrected item (same structure).
- If pass=true AND no issues found: omit the "revised" field entirely.
- issues: list each specific problem as a short sentence. Empty array if none.

Return ONLY this JSON object, no explanation:
{
  "pass": true,
  "score": 85,
  "issues": ["tldr does not start with a verb", "eli5 contains jargon term 'idempotent'"],
  "revised": { ...corrected item with same fields as the input... }
}`
}
