import { describe, it, expect } from 'vitest'
import { generateQualityReport } from '../generate.js'
import type { QualityRecord } from '../../quality/history.js'

function makeRecord(score: number, dims?: Partial<QualityRecord['dimensionScores']>): QualityRecord {
  const d = { structure: 80, depth: 80, accuracy: 100, uniqueness: 85, richness: 70, ...dims }
  return {
    contentId: 't',
    contentType: 'question',
    channel: 'sys',
    promptHash: 'h',
    totalScore: score,
    dimensionScores: d,
    generatedAt: '2026-05-11T00:00:00.000Z',
    thresholdAtTime: 75,
  }
}

describe('generateQualityReport', () => {
  it('generates a report with correct structure', () => {
    const records = [makeRecord(85), makeRecord(72), makeRecord(90)]
    const report = generateQualityReport('run-001', records)
    expect(report.runId).toBe('run-001')
    expect(report.generatedAt).toBeDefined()
    expect(report.byType.question).toBeDefined()
    expect(report.byType.question.count).toBe(3)
    expect(report.byType.question.mean).toBeCloseTo(82.33, 1)
  })

  it('includes dimension breakdowns', () => {
    const records = [makeRecord(85, { depth: 50 })]
    const report = generateQualityReport('run-001', records)
    const dims = report.byType.question.dimensions
    expect(dims.find(d => d.name === 'depth')?.avg).toBe(50)
    expect(dims.find(d => d.name === 'structure')?.avg).toBe(80)
  })

  it('includes bottom-N items', () => {
    const records = [makeRecord(90), makeRecord(50), makeRecord(70)]
    const report = generateQualityReport('run-001', records)
    expect(report.byType.question.bottomItems).toHaveLength(3)
    expect(report.byType.question.bottomItems[0].score).toBe(50)
  })

  it('shows trend direction with 4+ items', () => {
    const records = [makeRecord(70), makeRecord(75), makeRecord(80), makeRecord(85), makeRecord(90)]
    const report = generateQualityReport('run-001', records)
    expect(['up', 'down', 'flat']).toContain(report.byType.question.trend)
  })

  it('handles empty records without crashing', () => {
    const report = generateQualityReport('run-001', [])
    expect(report.byType).toEqual({})
  })
})
