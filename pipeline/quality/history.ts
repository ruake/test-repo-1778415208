import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { dirname } from 'path'

export interface DimensionScores {
  structure: number
  depth: number
  accuracy: number
  uniqueness: number
  richness: number
}

export interface QualityRecord {
  contentId: string
  contentType: string
  channel: string
  promptHash: string
  totalScore: number
  dimensionScores: DimensionScores
  generatedAt: string
  thresholdAtTime: number
}

const DEFAULT_PATH = process.env.QUALITY_HISTORY_PATH ?? '/tmp/quality-history.json'

function readRecords(path?: string): QualityRecord[] {
  const p = path ?? DEFAULT_PATH
  if (!existsSync(p)) return []
  try {
    return JSON.parse(readFileSync(p, 'utf8')) as QualityRecord[]
  } catch {
    console.warn(`[QualityHistory] Failed to parse ${p}, starting fresh`)
    return []
  }
}

function writeRecords(records: QualityRecord[], path?: string) {
  const p = path ?? DEFAULT_PATH
  const dir = dirname(p)
  if (dir) mkdirSync(dir, { recursive: true })
  writeFileSync(p, JSON.stringify(records, null, 2))
}

export function appendQualityRecord(record: QualityRecord, path?: string) {
  const records = readRecords(path)
  records.push(record)
  writeRecords(records, path)
}

export function getRecentRecords(contentType: string, limit: number, path?: string): QualityRecord[] {
  const records = readRecords(path)
  const clamped = Math.max(0, limit)
  return records
    .filter(r => r.contentType === contentType)
    .slice(-clamped)
}

export function getAllRecords(path?: string): QualityRecord[] {
  return readRecords(path)
}

export function clearQualityHistory(path?: string) {
  const p = path ?? DEFAULT_PATH
  writeRecords([], p)
}
