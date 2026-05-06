import { getSchema } from '../schema/content.js'
import { scoreContent } from '../quality/scorer.js'
import { getThreshold } from '../quality/thresholds.js'
import { isDuplicate } from '../quality/duplicate.js'

export interface ValidationResult {
  success: boolean
  data?: Record<string, unknown>
  score?: number
  errors: string[]
}

export function validateContent(raw: unknown, type: string): ValidationResult {
  const errors: string[] = []

  // 1. Zod schema validation
  const schema = getSchema(type)
  const parsed = schema.safeParse(raw)

  if (!parsed.success) {
    return {
      success: false,
      errors: parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`),
    }
  }

  const data = parsed.data as Record<string, unknown>

  // 2. Quality scoring
  const score = scoreContent(data, type)
  const threshold = getThreshold(type)

  if (score < threshold) {
    errors.push(`Quality score ${score} below threshold ${threshold}`)
  }

  // 3. Duplicate check
  if (isDuplicate(data, type)) {
    errors.push('Duplicate content detected')
  }

  const success = errors.length === 0

  return {
    success,
    data: success ? data : undefined,
    score: success ? score : undefined,
    errors,
  }
}
