/**
 * Self-critique stage.
 *
 * Sends a generated item back through opencode for a quality review pass.
 * The model acts as a technical editor: it checks factual accuracy, flags
 * problems, optionally returns a corrected version, and issues a pass/fail.
 *
 * Pipeline position: between Enricher and Storer.
 *   Generate → Validate → Enrich → [Critique] → Store
 */
import { callOpencode, parseResponse } from './generate.js'
import { buildCritiquePrompt, type CritiqueResult } from '../prompts/critique.js'
import { getSchema } from '../schema/content.js'

// Minimum score that passes (separate from the generation-time threshold)
const CRITIQUE_PASS_SCORE = 60

export class CritiqueFailError extends Error {
  readonly isCritiqueFail = true
  constructor(
    public readonly issues: string[],
    public readonly score: number,
  ) {
    super(`Critique failed (score=${score}): ${issues.join('; ')}`)
  }
}

/**
 * Run the self-critique stage.
 *
 * @param item     - enriched content item (post-enrich, pre-store)
 * @param type     - content type string
 * @param model    - opencode model to use for critique
 * @returns        - the (possibly revised) item if it passes
 * @throws CritiqueFailError if the item fails review
 */
export async function critiqueItem(
  item: Record<string, unknown>,
  type: string,
  model: string,
): Promise<Record<string, unknown>> {
  const prompt = buildCritiquePrompt(item, type)

  let raw: string
  try {
    raw = await callOpencode(prompt, model)
  } catch (err) {
    // If the critique call itself fails (network/model error), log and pass through
    // — we never want a critique failure to silently drop valid content
    console.warn(`[critique] AI call failed (${(err as Error).message}) — passing item through`)
    return item
  }

  const parsed = parseResponse(raw)
  if (!parsed || typeof parsed !== 'object') {
    console.warn('[critique] Could not parse critique response — passing item through')
    return item
  }

  const result = parsed as CritiqueResult

  if (result.issues?.length) {
    console.log(`[critique] Issues: ${result.issues.join(' | ')}`)
  }

  // Hard fail: model explicitly says pass=false or score is too low
  if (result.pass === false || (result.score != null && result.score < CRITIQUE_PASS_SCORE)) {
    throw new CritiqueFailError(result.issues ?? [], result.score ?? 0)
  }

  // Pass with revisions: validate the revised item against the schema before using it
  if (result.revised && typeof result.revised === 'object') {
    try {
      const schema = getSchema(type)
      const augmented = { ...result.revised, type, channel: item['channel'] }
      const validated = schema.safeParse(augmented)
      if (validated.success) {
        const revised = validated.data as Record<string, unknown>
        // Preserve enrichment metadata from the original
        return {
          ...revised,
          qualityScore:     item['qualityScore'],
          sourcePromptHash: item['sourcePromptHash'],
          relatedIds:       item['relatedIds'],
          generatedAt:      item['generatedAt'],
          critiqueScore:    result.score,
          critiqueIssues:   result.issues,
        }
      } else {
        console.warn('[critique] Revised item failed schema validation — using original')
      }
    } catch {
      console.warn('[critique] Schema validation of revised item threw — using original')
    }
  }

  // Clean pass (or revised item failed re-validation): return original with critique metadata
  return {
    ...item,
    critiqueScore:  result.score ?? 100,
    critiqueIssues: result.issues ?? [],
  }
}
